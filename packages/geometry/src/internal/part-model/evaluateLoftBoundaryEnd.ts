import type {
  IAutoMovieConstructionLoft,
  IAutoMovieOrientedPlane,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILoftLoop } from "../construction-profile/ILoftLoop";
import { readLoftLoop } from "../construction-profile/readLoftLoop";
import { weldDistance } from "../mesh-topology/weldDistance";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IDrawnLoop } from "../section-form/IDrawnLoop";
import { prepareDrawnLoop } from "../section-form/prepareDrawnLoop";
import { readSectionFrame } from "../section-form/readSectionFrame";
import { frameConstructionViews } from "../solid-construction/frameConstructionViews";
import { add, cross, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { ILoftBoundaryEnd } from "./ILoftBoundaryEnd";

/**
 * Evaluate one labelled end ring of an `IAutoMovieConstructionLoft` in the shared link frame,
 * including its section plane, outward axial direction, marks, sharp corners and one-sided
 * surface derivatives for G0/G1 continuity proofs.
 */
export function evaluateLoftBoundaryEnd(
  loft: IAutoMovieConstructionLoft,
  loopName: string,
  end: "first" | "last",
  frameInLink: IAutoMovieTransform,
): { readonly ok: true; readonly value: ILoftBoundaryEnd } | { readonly ok: false; readonly reason: string } {
  const loop: IAutoMovieConstructionLoft.ILoop | undefined = loft.loops.find(
    (candidate) => candidate.name === loopName,
  );
  if (!loop) {
    return { ok: false, reason: `Loft "${loft.name}" has no loop "${loopName}".` };
  }
  const axisResult = frameConstructionViews(loft.axis);
  if (!axisResult.success) {
    return {
      ok: false,
      reason: axisResult.errors[0]?.reason ?? `Invalid axis on loft "${loft.name}".`,
    };
  }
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
  const secFrameLocal: IAutoMovieOrientedPlane = readSectionFrame(axis, endStation);
  const stepIn: number = Math.min(1e-4, axialSpan * 0.01);
  const inwardStation: number =
    end === "first" ? endStation + stepIn : endStation - stepIn;
  const inwardFrameLocal: IAutoMovieOrientedPlane = readSectionFrame(axis, inwardStation);
  const outwardAxisLocal: IAutoMovieVector3 = normalize(
    subtract(secFrameLocal.origin, inwardFrameLocal.origin),
  );
  if (length(outwardAxisLocal) === 0) {
    return { ok: false, reason: `Degenerate loft axis at station ${endStation} m.` };
  }

  const firstFrameLocal: IAutoMovieOrientedPlane = readSectionFrame(axis, drawn.marks[0]!);
  const secondFrameLocal: IAutoMovieOrientedPlane = readSectionFrame(axis, drawn.marks[1]!);
  const advance: number = dot(
    subtract(secondFrameLocal.origin, firstFrameLocal.origin),
    firstFrameLocal.normal,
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

  const toLinkPoint = preparePoint({
    position: frameInLink.translation,
    rotation: frameInLink.rotation,
  });
  const toLinkDir = (v: IAutoMovieVector3): IAutoMovieVector3 =>
    rotateVector(frameInLink.rotation, v);

  const plane: IAutoMovieOrientedPlane = {
    origin: toLinkPoint(secFrameLocal.origin),
    x: toLinkDir(secFrameLocal.x),
    y: toLinkDir(secFrameLocal.y),
    normal: toLinkDir(secFrameLocal.normal),
  };
  const outwardAxis: IAutoMovieVector3 = toLinkDir(outwardAxisLocal);

  const stationTol: number = weldDistance(Math.max(1, Math.abs(endStation)));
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

  const marks: ILoftBoundaryEnd["marks"][number][] = endSection.outline.map(
    (
      knot: IAutoMovieConstructionLoft.IKnot,
      index: number,
    ): ILoftBoundaryEnd["marks"][number] => {
      const phase: number = endOutline.phases[index]!;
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

  // The end and two steps into the part, over which the slope along the stations is read.
  const hDeriv: number = Math.min(1e-5, axialSpan * 1e-4);
  const inward: 1 | -1 = end === "first" ? 1 : -1;
  const steps: readonly (readonly [number, IAutoMovieOrientedPlane])[] = [0, 1, 2].map((step) => {
    const station: number = endStation + inward * step * hDeriv;
    return [station, step === 0 ? secFrameLocal : readSectionFrame(axis, station)];
  });
  const read2D = (
    phase: number,
    within: number,
  ): ReturnType<typeof endOutline.at> => {
    const shift: number = Math.floor(within);
    return endOutline.at(phase - shift, within - shift);
  };

  return {
    ok: true,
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
      sample(
        phase: number,
        within: number = phase,
      ): ReturnType<ILoftBoundaryEnd["sample"]> {
        const [[xMm, yMm], dPhaseMm] = read2D(phase, within);
        const point: IAutoMovieVector3 = toLinkPoint(
          liftLocal(secFrameLocal, { x: xMm / 1000, y: yMm / 1000 }),
        );
        const tRingLocal: IAutoMovieVector3 = add(
          scale(secFrameLocal.x, dPhaseMm[0] / 1000),
          scale(secFrameLocal.y, dPhaseMm[1] / 1000),
        );

        const line = drawn.line(((phase % 1) + 1) % 1);
        const [p0, p1, p2] = steps.map(([station, frame]) => liftLocal(frame, line(station)));
        const tStatLocal: IAutoMovieVector3 = scale(
          subtract(scale(subtract(p1!, p0!), 4), subtract(p2!, p0!)),
          inward / (2 * hDeriv),
        );

        const ringLen: number = length(tRingLocal);
        const statLen: number = length(tStatLocal);
        const normalRawLocal: IAutoMovieVector3 = scale(
          cross(tRingLocal, tStatLocal),
          outwardSign,
        );
        const normalLen: number = length(normalRawLocal);
        const tangentTol: number = weldDistance(1);
        const degenerateTangent: boolean =
          ringLen <= tangentTol || statLen <= tangentTol || normalLen <= tangentTol;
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
      },
    },
  };
}
