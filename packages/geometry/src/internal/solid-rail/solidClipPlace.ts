import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidClip } from "../../geometry/solid/IAutoMovieSolidClip";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import * as AutoMovieGeometrySolidCycleOperations from "../../operations/AutoMovieGeometrySolidCycleOperations";
import type { ISolidClipPlaceBest } from "./ISolidClipPlaceBest";
import { SOLID_CLIP_SNAP } from "./SOLID_CLIP_SNAP";

const solidCycleDivide = AutoMovieGeometrySolidCycleOperations.solidCycleDivide;
const solidCycleFoot = AutoMovieGeometrySolidCycleOperations.solidCycleFoot;
const solidCycleShift = AutoMovieGeometrySolidCycleOperations.solidCycleShift;

/**
 * Place a rail crossing into the face trim it lies on.
 *
 * That is the trim holding its vertex, else the nearest in the face's
 * chart, split at the crossing's foot.
 */
export function solidClipPlace(
  body: IAutoMovieSolidBody.IBody,
  face: number,
  p: IAutoMovieSolidClip.IRailPoint,
): [IAutoMovieSolidCycle.ICycle, number] | null {
  const f: IAutoMovieSolidBody.IFace = body.faces[face]!;
  const period: number | undefined = f.surface.period;
  const c: [number, number] = p.chart.get(face)!;
  let best: ISolidClipPlaceBest | null = null;
  for (const cycle of f.cycles) {
    const at: number = cycle.vertices.indexOf(p.vertex);
    if (at >= 0) return [cycle, at];
    const foot: IAutoMovieSolidCycle.IFoot = solidCycleFoot(
      cycle,
      c[0],
      c[1],
      period,
    );
    if (best === null || foot.distance < best.foot.distance)
      best = { cycle, foot };
  }
  if (best === null) return null;
  const { cycle, foot } = best;

  // A crossing found off its trim by no more than the rounding of its chart point is moved onto the trim: the bisection that placed it
  // reads the next face's surface, and a crossing left a few units in the last place inside a band whose end the cut crosses would
  // fence a sliver no triangulation can open.
  if (
    foot.share > 0 &&
    foot.share < 1 &&
    foot.distance <= SOLID_CLIP_SNAP * (1 + Math.abs(c[0]) + Math.abs(c[1]))
  ) {
    const a: [number, number] = cycle.chart[foot.segment]!;
    const b: [number, number] =
      cycle.chart[(foot.segment + 1) % cycle.chart.length]!;
    const bv: number = solidCycleShift(b[1], a[1], period);
    const snapped: [number, number] = [
      a[0] === b[0] ? a[0] : a[0] + foot.share * (b[0] - a[0]),
      a[1] === bv ? a[1] : a[1] + foot.share * (bv - a[1]),
    ];
    c[0] = snapped[0];
    c[1] = solidCycleShift(snapped[1], c[1], period);
    p.chart.set(face, [c[0], c[1]]);
  }
  const other: number = p.faces.find((x: number): boolean => x !== face)!;
  const old: IAutoMovieSolidCycle.INeighbour =
    cycle.neighbours[foot.segment]!;
  const there: [number, number] =
    old.face === other
      ? p.chart.get(other)!
      : [
          old.from[0] + foot.share * (old.to[0] - old.from[0]),
          old.from[1] + foot.share * (old.to[1] - old.from[1]),
        ];
  const k: number = foot.segment + 1;

  // The segment the crossing is placed into becomes two chords; every other segment keeps the exact boundary it lies on.
  solidCycleDivide(cycle, foot.segment);
  cycle.vertices.splice(k, 0, p.vertex);
  cycle.chart.splice(k, 0, [
    c[0],
    solidCycleShift(c[1], cycle.chart[foot.segment]![1], period),
  ]);
  cycle.neighbours.splice(
    foot.segment,
    1,
    { face: old.face, from: old.from, to: there },
    { face: old.face, from: there, to: old.to },
  );
  return [cycle, k];
}
