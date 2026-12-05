import { AutoMovieEngineLoftPoint, AutoMovieEngineSolidVector, AutoMovieEngineViewChain } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft, IAutoMovieHumanConicSection, IAutoMovieLoftChain, IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewLoft } from "@automovie/interface";
import type { AutoMovieHumanRootMerge } from "../../../generation/AutoMovieHumanRootMerge";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftCreate } from "../../conic/conic-loft/humanConicLoftCreate";
import { humanConicSectionChain } from "../../conic/conic-section/humanConicSectionChain";
import { humanConicSectionOffsets } from "../../conic/conic-section/humanConicSectionOffsets";

type IPlace = AutoMovieHumanRootMerge.IPlace;

/**
 * The child with the named extremes moved along their own rays from the
 * child's path, each until it stands its distance outside the parent.
 *
 * The parent is read as its own lofted wall, one ring a millimetre, cast
 * against as triangles. Where a ray meets the parent nowhere, past its end,
 * the section keeps its own size.
 */
export function humanRootMergeRegister(
  child: IAutoMovieHumanConicLoft.IFamily,
  parent: IAutoMovieHumanConicLoft.IFamily,
  places: readonly IPlace[],
): IAutoMovieHumanConicLoft.IFamily {
  if (places.length === 0) return child;
  const axis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(child);
  const cast: Cast = caster(
    parent,
    places.map(
      ({ knot }: IPlace): readonly number[] => axis.at(child.knots[knot]!).origin,
    ),
  );
  const at: number[] = humanConicSectionOffsets(child.layout).at;
  const extremes: number[] = child.layout.anchors.flatMap(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): number[] =>
      anchor.kind === "u" || anchor.kind === "v" ? [k] : [],
  );
  const values: number[][] = child.values.map((row: number[]): number[] => [
    ...row,
  ]);
  for (const { knot, side, proud, arc } of places) {
    if (arc === true) {
      shoulder(
        child,
        values,
        knot,
        side,
        proud,
        axis.at(child.knots[knot]!),
        cast,
      );
      continue;
    }
    const f: number = at[extremes[side]!]!;
    const u: number = values[f]![knot]!;
    const v: number = values[f + 1]![knot]!;
    const size: number = Math.hypot(u, v);
    const frame: IAutoMovieLoftSectionFrame = axis.at(child.knots[knot]!);
    const skin: number | null = cast(frame.origin, [
      (u * frame.u[0] + v * frame.v[0]) / size,
      (u * frame.u[1] + v * frame.v[1]) / size,
      (u * frame.u[2] + v * frame.v[2]) / size,
    ]);
    if (skin === null) continue;
    values[f]![knot] = (u * (skin + proud)) / size;
    values[f + 1]![knot] = (v * (skin + proud)) / size;
  }
  return { ...child, values };
}

/** The shoulder of one arc of one section, solved for where its middle stands. */
function shoulder(
  child: IAutoMovieHumanConicLoft.IFamily,
  values: number[][],
  knot: number,
  side: number,
  proud: number,
  frame: IAutoMovieLoftSectionFrame,
  cast: Cast,
): void {
  const { at, shoulders }: IAutoMovieHumanConicSection.IOffsetsResult =
    humanConicSectionOffsets(child.layout);
  if (child.layout.anchors.length !== 4)
    throw new Error(
      "root merge: " + child.name + " has no single arc in a quarter",
    );
  const row: number = shoulders + side;
  const next: number = (side + 1) % 4;
  function angle(k: number): number {
    return Math.atan2(values[at[k]! + 1]![knot]!, values[at[k]!]![knot]!);
  }
  const from: number = angle(side);
  const span: number =
    (((angle(next) - from) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const phase: number = from + span / 2;
  const [x, y]: number[] = [Math.cos(phase), Math.sin(phase)];
  const skin: number | null = cast(frame.origin, [
    x! * frame.u[0] + y! * frame.v[0],
    x! * frame.u[1] + y! * frame.v[1],
    x! * frame.u[2] + y! * frame.v[2],
  ]);
  if (skin === null) return;
  function reach(rho: number): number {
    const fields: number[] = values.map((r: number[]): number => r[knot]!);
    fields[row] = rho;
    return AutoMovieEngineViewChain.radius(
      humanConicSectionChain(fields, child.layout),
      phase,
    );
  }
  let [low, high]: [number, number] = ARC_SHOULDER;
  for (let k: number = 0; k < 40; ++k) {
    const middle: number = (low + high) / 2;
    if (reach(middle) < skin + proud) low = middle;
    else high = middle;
  }
  values[row]![knot] = (low + high) / 2;
}

/** The shoulders an arc may be solved to. */
const ARC_SHOULDER: [number, number] = [0.3, 0.62];

/** A ray's distance to a wall, mm, or null where it meets none. */
type Cast = (
  origin: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
) => number | null;

/** The parent's wall about some points, cast against as triangles. */
function caster(
  parent: IAutoMovieHumanConicLoft.IFamily,
  centres: readonly (readonly number[])[],
): Cast {
  const tip: IAutoMovieHumanConicLoft.ITip | null = parent.tips?.[1] ?? null;
  const to: number = tip === null ? parent.knots.at(-1)! : tip.from;
  const from: number = Math.max(parent.knots[0]!, to - REGISTER_SPAN_MM);
  const count: number = Math.ceil(to - from);
  const stations: number[] = Array.from(
    { length: count + 1 },
    (_: unknown, k: number): number =>
      k === count ? to : from + ((to - from) * k) / count,
  );
  const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
    parent,
    stations,
  );
  if (loft.chain === null)
    throw new Error("root merge: " + parent.name + " does not loft");
  const chain: IAutoMovieLoftChain = loft.chain;
  const dome: number[] =
    tip === null
      ? []
      : Array.from(
          { length: REGISTER_RINGS },
          (_: unknown, k: number): number =>
            tip.from + ((tip.tip - tip.from) * (k + 1)) / (REGISTER_RINGS + 1),
        );
  const rings: AutoMovieVector3Tuple[][] = [...stations, ...dome].map(
    (s: number): AutoMovieVector3Tuple[] => {
      const point: (t: number) => AutoMovieVector3Tuple =
        AutoMovieEngineLoftPoint.sampler(chain, s);
      return Array.from(
        { length: REGISTER_PHASES },
        (_: unknown, k: number): AutoMovieVector3Tuple =>
          point((2 * Math.PI * k) / REGISTER_PHASES),
      );
    },
  );
  const triangles: AutoMovieVector3Tuple[][] = [];
  for (let i: number = 0; i + 1 < rings.length; ++i)
    for (let k: number = 0; k < REGISTER_PHASES; ++k) {
      const j: number = (k + 1) % REGISTER_PHASES;
      const a: AutoMovieVector3Tuple = rings[i]![k]!;
      const far: boolean = centres.every(
        (o: readonly number[]): boolean =>
          Math.hypot(a[0] - o[0]!, a[1] - o[1]!, a[2] - o[2]!) >
          REGISTER_SPAN_MM,
      );
      if (far) continue;
      const c: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
        rings[i + 1]![j]!,
        a,
      );
      triangles.push([
        a,
        AutoMovieEngineSolidVector.sub(rings[i + 1]![k]!, a),
        c,
      ]);
      triangles.push([
        a,
        c,
        AutoMovieEngineSolidVector.sub(rings[i]![j]!, a),
      ]);
    }
  return (
    origin: AutoMovieVector3Tuple,
    direction: AutoMovieVector3Tuple,
  ): number | null => {
    let best: number | null = null;
    for (const [a, e, f] of triangles) {
      const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
        direction,
        f!,
      );
      const det: number = AutoMovieEngineSolidVector.dot(e!, q);
      if (det === 0) continue;
      const w: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
        origin,
        a!,
      );
      const x: number = AutoMovieEngineSolidVector.dot(w, q) / det;
      if (x < 0 || x > 1) continue;
      const r: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
        w,
        e!,
      );
      const y: number = AutoMovieEngineSolidVector.dot(direction, r) / det;
      if (y < 0 || x + y > 1) continue;
      const h: number = AutoMovieEngineSolidVector.dot(f!, r) / det;
      if (h > 0 && (best === null || h < best)) best = h;
    }
    return best;
  };
}

/** How far from a place, and along the parent from its end, its wall is read, mm. */
const REGISTER_SPAN_MM: number = 130;

/** Phases of each ring the parent is cast against as, and rings of its closed end. */
const REGISTER_PHASES: number = 240;

const REGISTER_RINGS: number = 24;
