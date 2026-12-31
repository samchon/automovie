import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
  IAutoMovieGeometryError,
  IAutoMovieOrientedPlane,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { ILoftLoop } from "../construction-profile/ILoftLoop";
import { readLoftLoop } from "../construction-profile/readLoftLoop";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { weldDistance } from "../mesh-topology/weldDistance";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import type { IDrawnLine } from "../section-form/IDrawnLine";
import type { IDrawnLoop } from "../section-form/IDrawnLoop";
import type { ISectionRates } from "../section-form/ISectionRates";
import { prepareDrawnLoop } from "../section-form/prepareDrawnLoop";
import { readSectionFrame } from "../section-form/readSectionFrame";
import { readSectionRates } from "../section-form/readSectionRates";
import { add, cross, dot, length, scale, subtract } from "../vectors/vector3";
import { mergeAxisMarks } from "../view-loft-inputs/mergeAxisMarks";
import type { ILoftBoundaryEnd } from "./ILoftBoundaryEnd";
import type { ILoftTangents } from "./ILoftTangents";
import { prepareLoftAxes } from "./prepareLoftAxes";
import { preparePartPlacement } from "./preparePartPlacement";

/**
 * Evaluate one labelled end ring of an `IAutoMovieConstructionLoft` in the shared link frame,
 * including its section plane, outward axial direction, marks, sharp corners and one-sided
 * surface derivatives for G0/G1 continuity proofs.
 *
 * @param axisOf The axes that the request has prepared.
 * @param size The reflection and the scale of the part, if it has any.
 */
export function evaluateLoftBoundaryEnd(
  loft: IAutoMovieConstructionLoft,
  loopName: string,
  end: "first" | "last",
  frameInLink: IAutoMovieTransform,
  axisOf: ReturnType<typeof prepareLoftAxes> = prepareLoftAxes(),
  size: Pick<IAutoMovieGeometryPartCompiled.IBoundary, "mirror" | "scale"> = {},
):
  | {
      readonly ok: true;
      readonly value: ILoftBoundaryEnd;
      /** What the axis of the loft tells beside its frames. */
      readonly warnings: readonly IAutoMovieGeometryError[];
    }
  | { readonly ok: false; readonly reason: string } {
  const loop: IAutoMovieConstructionLoft.ILoop | undefined = loft.loops.find(
    (candidate) => candidate.name === loopName,
  );
  if (!loop) {
    return { ok: false, reason: `Loft "${loft.name}" has no loop "${loopName}".` };
  }
  const axisResult = axisOf(loft);
  if (!axisResult.success)
    return { ok: false, reason: axisResult.errors.map(({ reason }) => reason).join(" ") };
  const read: ILoftLoop | string = readLoftLoop(loop);
  if (typeof read === "string") return { ok: false, reason: read };
  const drawn: IDrawnLoop | string = prepareDrawnLoop(loop, read);
  if (typeof drawn === "string") return { ok: false, reason: drawn };

  const loopSections = loop.sections;
  const sectionIndex: number = end === "first" ? 0 : loopSections.length - 1;
  const endSection: IAutoMovieConstructionLoft.ISection = loopSections[sectionIndex]!;
  if (endSection.outline.length < 3) {
    return {
      ok: false,
      reason: `Boundary end "${end}" on loop "${loopName}" collapses to a point and cannot join a ring.`,
    };
  }

  const endStation: number = end === "first" ? drawn.marks[0]! : drawn.marks.at(-1)!;
  const farStation: number = end === "first" ? drawn.marks.at(-1)! : drawn.marks[0]!;
  const axialSpan: number = Math.abs(farStation - endStation);
  if (axialSpan <= 0) {
    return { ok: false, reason: `Loop "${loopName}" has zero axial span.` };
  }

  const axis = axisResult.value;
  const rates: ISectionRates | null = readSectionRates(axis, endStation, end);
  const secFrameLocal: IAutoMovieOrientedPlane = rates?.frame ?? readSectionFrame(axis, endStation);
  const slope: number = rates === null ? 0 : dot(rates.origin, secFrameLocal.normal);
  /** The slopes of an axis that crosses the plane, which only a surface normal needs. */
  const crossing: ISectionRates | null = slope === 0 ? null : rates;
  const advance: number = crossing === null ? advanceToNextMark(drawn.marks) : slope;
  if (advance === 0) {
    return { ok: false, reason: `The loft axis does not cross its section plane at station ${endStation} m.` };
  }
  const outwardAxisLocal: IAutoMovieVector3 = scale(
    secFrameLocal.normal,
    (advance > 0) === (end === "last") ? 1 : -1,
  );
  const area: number = measurePlanarArea(
    endSection.outline.map(({ point: [x, y] }) => ({ x, y })),
  );
  if (area === 0) {
    return { ok: false, reason: `Boundary outline at station ${endStation} m encloses zero area.` };
  }
  const turn: 1 | -1 = area > 0 ? 1 : -1;
  const hole: boolean = loop.hole === true;
  // Matches meshSections.ts outward triangle winding rule.
  const forward: boolean = ((advance > 0) !== hole) === (turn === 1);
  const outwardSign: 1 | -1 = forward ? 1 : -1;
  // A reflection turns a cross product of two reflected tangents over.
  const [mx, my, mz] = size.mirror ?? [1, 1, 1];
  const linkSign: 1 | -1 = mx * my * mz > 0 === forward ? 1 : -1;

  const { point: toLinkPoint, direction: toLinkDir } = preparePartPlacement({ ...size, frameInLink });

  const plane: IAutoMovieOrientedPlane = {
    origin: toLinkPoint(secFrameLocal.origin),
    x: toLinkDir(secFrameLocal.x),
    y: toLinkDir(secFrameLocal.y),
    normal: toLinkDir(secFrameLocal.normal),
  };
  const outwardAxis: IAutoMovieVector3 = toLinkDir(outwardAxisLocal);

  const stationTol: number = weldDistance(Math.max(axialSpan, Math.abs(endStation)));
  let holeCountAtEnd: number = 0;
  let outerCountAtEnd: number = 0;
  for (const candidate of loft.loops) {
    const candidateSections = candidate === loop ? loopSections : candidate.sections;
    const touches: boolean =
      Math.abs(candidateSections[0]!.station - endStation) <= stationTol ||
      Math.abs(candidateSections.at(-1)!.station - endStation) <= stationTol;
    if (!touches) continue;
    if (candidate.hole === true) holeCountAtEnd += 1;
    else outerCountAtEnd += 1;
  }

  const endOutline = read.outlines[sectionIndex]!;
  const liftLocal = (f: IAutoMovieOrientedPlane, pt: IAutoMovieVector2): IAutoMovieVector3 =>
    add(f.origin, add(scale(f.x, pt.x), scale(f.y, pt.y)));

  let outlineReach: number = 0;
  const marks: ILoftBoundaryEnd["marks"][number][] = endSection.outline.map(
    (
      knot: IAutoMovieConstructionLoft.IKnot,
      index: number,
    ): ILoftBoundaryEnd["marks"][number] => {
      const phase: number = endOutline.phases[index]!;
      outlineReach = Math.max(outlineReach, Math.abs(knot.point[0]), Math.abs(knot.point[1]));
      const ptLocal: IAutoMovieVector3 = liftLocal(secFrameLocal, {
        x: knot.point[0],
        y: knot.point[1],
      });
      return {
        mark: knot.mark,
        corner: knot.corner === true,
        phase,
        point: toLinkPoint(ptLocal),
      };
    },
  );

  // A ring derivative is measured in metres per turn. The station
  // derivative is dimensionless and their cross product scales with both.
  const ringTolerance: number = weldDistance(outlineReach);
  const read2D = (
    phase: number,
    within: number,
  ): ReturnType<typeof endOutline.at> => {
    const shift: number = Math.floor(within);
    return endOutline.at(phase - shift, within - shift);
  };

  return {
    ok: true,
    warnings: axisResult.warnings ?? [],
    value: {
      station: endStation,
      axialSpan,
      plane,
      outwardAxis,
      hole,
      holeCountAtEnd,
      outerCountAtEnd,
      turn,
      marks,
      knots: drawn.knots,
      enclose: crossing && ((from: number, to: number): ILoftTangents => {
        const { place, drift, radius }: ReturnType<typeof drawn.enclose> = drawn.enclose(end, from, to);
        const along: number = linkSign * Math.sign(to - from);
        const across = ([x, y]: AutoMovieVector2Tuple): IAutoMovieVector3 =>
          add(scale(secFrameLocal.x, x), scale(secFrameLocal.y, y));
        return {
          ring: [0, 1, 2].map((i): IAutoMovieVector3 => toLinkDir(scale(
            across([place[i + 1]![0] - place[i]![0], place[i + 1]![1] - place[i]![1]]),
            along,
          ))),
          station: place.map(([x, y], i): IAutoMovieVector3 => toLinkDir(add(
            add(crossing.origin, add(scale(crossing.x, x), scale(crossing.y, y))),
            scale(across(drift[i]!), crossing.station),
          ))),
          radius: Math.abs(crossing.station) * radius,
        };
      }),
      point(phase: number, within: number = phase): IAutoMovieVector3 {
        const [[x, y]] = read2D(phase, within);
        return toLinkPoint(liftLocal(secFrameLocal, { x: x / 1000, y: y / 1000 }));
      },
      cubic(from, to) {
        const within = (from + to) / 2;
        const [[x0, y0], [dx0, dy0]] = read2D(from, within);
        const [[x1, y1], [dx1, dy1]] = read2D(to, within);
        const step = (to - from) / 3;
        const at = (x: number, y: number): IAutoMovieVector3 =>
          toLinkPoint(liftLocal(secFrameLocal, { x: x / 1000, y: y / 1000 }));
        return [
          at(x0, y0),
          at(x0 + step * dx0, y0 + step * dy0),
          at(x1 - step * dx1, y1 - step * dy1),
          at(x1, y1),
        ];
      },
      bendable: crossing?.station === 1,
      sample: crossing && ((
        phase: number,
        within: number = phase,
      ): ReturnType<NonNullable<ILoftBoundaryEnd["sample"]>> => {
        const [[xMm, yMm], dPhaseMm] = read2D(phase, within);
        const point: IAutoMovieVector3 = toLinkPoint(
          liftLocal(secFrameLocal, { x: xMm / 1000, y: yMm / 1000 }),
        );
        const tRingLocal: IAutoMovieVector3 = add(
          scale(secFrameLocal.x, dPhaseMm[0] / 1000),
          scale(secFrameLocal.y, dPhaseMm[1] / 1000),
        );

        // The plane carries the point of the line, and the line moves in the plane.
        const line: IDrawnLine = drawn.line(((phase % 1) + 1) % 1);
        const place: IAutoMovieVector2 = line(endStation);
        const drift: IAutoMovieVector2 = line.slope(endStation);
        const tStatLocal: IAutoMovieVector3 = add(
          add(crossing.origin, add(scale(crossing.x, place.x), scale(crossing.y, place.y))),
          scale(add(scale(secFrameLocal.x, drift.x), scale(secFrameLocal.y, drift.y)), crossing.station),
        );

        const ringLen: number = length(tRingLocal);
        const statLen: number = length(tStatLocal);
        const normalRawLocal: IAutoMovieVector3 = scale(
          cross(tRingLocal, tStatLocal),
          outwardSign,
        );
        const normalLen: number = length(normalRawLocal);
        const degenerateTangent: boolean =
          ringLen <= ringTolerance || statLen <= weldDistance(1) ||
          normalLen <= weldDistance(ringLen) * statLen;
        const ringTangent: IAutoMovieVector3 = degenerateTangent
          ? { x: 0, y: 0, z: 0 }
          : toLinkDir(scale(tRingLocal, 1 / ringLen));
        const outwardNormal: IAutoMovieVector3 = degenerateTangent
          ? { x: 0, y: 0, z: 0 }
          : toLinkDir(scale(normalRawLocal, 1 / normalLen));
        return {
          point,
          ringTangent,
          stationDerivative: toLinkDir(tStatLocal),
          outwardNormal,
          degenerateTangent,
        };
      }),
    },
  };

  /**
   * Metres across the section plane between the end and the mark of the wall beside it, along
   * rising stations. The drawing of the wall turns its faces by the same sign.
   */
  function advanceToNextMark(stations: readonly number[]): number {
    const marks: readonly number[] = mergeAxisMarks(axis, stations, DRAWN_DEVIATION / 2);
    const next: number = end === "first" ? marks[1]! : marks.at(-2)!;
    const way: number = dot(
      subtract(readSectionFrame(axis, next).origin, secFrameLocal.origin),
      secFrameLocal.normal,
    );
    return end === "first" ? way : -way;
  }
}
