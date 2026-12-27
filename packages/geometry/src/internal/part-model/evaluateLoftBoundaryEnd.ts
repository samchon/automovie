import type {
  IAutoMovieConstructionLoft,
  IAutoMovieOrientedPlane,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILoftLoop } from "../construction-profile/ILoftLoop";
import { readLoftLoop } from "../construction-profile/readLoftLoop";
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
  const drawn: IDrawnLoop | string = prepareDrawnLoop(loop);
  if (typeof drawn === "string") return { ok: false, reason: drawn };

  const sectionIndex: number = end === "first" ? 0 : loop.sections.length - 1;
  const endSection: IAutoMovieConstructionLoft.ISection = loop.sections[sectionIndex]!;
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

  let holeCountAtEnd: number = 0;
  let outerCountAtEnd: number = 0;
  for (const candidate of loft.loops) {
    const touches: boolean =
      Math.abs(candidate.sections[0]!.station - endStation) <= 1e-9 ||
      Math.abs(candidate.sections.at(-1)!.station - endStation) <= 1e-9;
    if (!touches) continue;
    if (candidate.hole === true) holeCountAtEnd += 1;
    else outerCountAtEnd += 1;
  }

  const endOutline = read.outlines[sectionIndex]!;
  const liftLocal = (station: number, pt: IAutoMovieVector2): IAutoMovieVector3 => {
    const f: IAutoMovieOrientedPlane = readSectionFrame(axis, station);
    return add(f.origin, add(scale(f.x, pt.x), scale(f.y, pt.y)));
  };

  const marks: ILoftBoundaryEnd["marks"][number][] = endSection.outline.map(
    (
      knot: IAutoMovieConstructionLoft.IKnot,
      index: number,
    ): ILoftBoundaryEnd["marks"][number] => {
      const phase: number = endOutline.phases[index]!;
      const ptLocal: IAutoMovieVector3 = liftLocal(endStation, {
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

  const hDeriv: number = Math.min(1e-5, axialSpan * 1e-4);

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
      sample(
        phase: number,
        within?: number,
      ): ReturnType<ILoftBoundaryEnd["sample"]> {
        const wRaw: number = within === undefined ? phase : within;
        const shift: number = Math.floor(wRaw);
        const w: number = wRaw - shift;
        const pInTurn: number = phase - shift;
        const wrapped: number = ((phase % 1) + 1) % 1;
        const [ptMm, dPhaseMm] = endOutline.at(pInTurn, w);
        const pt2: IAutoMovieVector2 = { x: ptMm[0] / 1000, y: ptMm[1] / 1000 };
        const pointLocal: IAutoMovieVector3 = liftLocal(endStation, pt2);
        const tRingLocal: IAutoMovieVector3 = add(
          scale(secFrameLocal.x, dPhaseMm[0] / 1000),
          scale(secFrameLocal.y, dPhaseMm[1] / 1000),
        );

        const line = drawn.line(wrapped);
        let tStatLocal: IAutoMovieVector3;
        if (end === "last") {
          const p0: IAutoMovieVector3 = liftLocal(endStation, line(endStation));
          const p1: IAutoMovieVector3 = liftLocal(
            endStation - hDeriv,
            line(endStation - hDeriv),
          );
          const p2: IAutoMovieVector3 = liftLocal(
            endStation - 2 * hDeriv,
            line(endStation - 2 * hDeriv),
          );
          tStatLocal = scale(
            add(subtract(scale(p0, 3), scale(p1, 4)), p2),
            1 / (2 * hDeriv),
          );
        } else {
          const p0: IAutoMovieVector3 = liftLocal(endStation, line(endStation));
          const p1: IAutoMovieVector3 = liftLocal(
            endStation + hDeriv,
            line(endStation + hDeriv),
          );
          const p2: IAutoMovieVector3 = liftLocal(
            endStation + 2 * hDeriv,
            line(endStation + 2 * hDeriv),
          );
          tStatLocal = scale(
            subtract(add(scale(p1, 4), scale(p0, -3)), p2),
            1 / (2 * hDeriv),
          );
        }

        const ringLen: number = length(tRingLocal);
        const statLen: number = length(tStatLocal);
        const normalRawLocal: IAutoMovieVector3 = scale(
          cross(tRingLocal, tStatLocal),
          outwardSign,
        );
        const normalLen: number = length(normalRawLocal);
        const degenerateTangent: boolean =
          ringLen <= 1e-12 || statLen <= 1e-12 || normalLen <= 1e-12;
        const ringTangent: IAutoMovieVector3 = degenerateTangent
          ? { x: 0, y: 0, z: 0 }
          : toLinkDir(scale(tRingLocal, 1 / ringLen));
        const outwardNormal: IAutoMovieVector3 = degenerateTangent
          ? { x: 0, y: 0, z: 0 }
          : toLinkDir(scale(normalRawLocal, 1 / normalLen));
        return {
          point: toLinkPoint(pointLocal),
          ringTangent,
          stationDerivative: toLinkDir(tStatLocal),
          outwardNormal,
          degenerateTangent,
        };
      },
    },
  };
}
