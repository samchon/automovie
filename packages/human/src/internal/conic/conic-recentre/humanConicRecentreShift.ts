import {
  AutoMovieEngineNaturalSpline,
  AutoMovieEngineViewChain,
} from "@automovie/engine";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicRecentre,
  IAutoMovieHumanConicSection,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { humanConicSectionOffsets } from "../conic-section/humanConicSectionOffsets";
import { humanConicSectionResolve } from "../conic-section/humanConicSectionResolve";

/**
 * The family's knot values about the new origin line: every extreme's `u` less the line's `u` and its `v` less the line's `v`; shares,
 * turns and shoulders as given.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A point's coordinates about a moved origin are its coordinates less the move; every dependent anchor and shoulder is defined on the extremes' own triangle and is unchanged.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One pass over the extremes, then the admission of both sections at every knot and at every middle between two knots.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses a `v` move of a family that stands on its median line, an origin that leaves the extremes' span, a guide at its box bound before or after, and a section no longer star-shaped; nothing is clamped to pass.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in fields times knots.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure re-expression coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns fresh rows.
 */
export function humanConicRecentreShift(
  family: IAutoMovieHumanConicRecentre.IFields,
  line: IAutoMovieHumanConicRecentre.ILine,
): number[][] {
  const { knots, layout } = family;
  if (line.u.length !== knots.length || line.v.length !== knots.length)
    throw new Error("recentre: the origin line needs one shift per knot");
  const median: boolean =
    layout.mirror ||
    layout.anchors.some(
      (anchor: IAutoMovieHumanConicSection.IAnchor): boolean =>
        anchor.mid === true,
    );
  if (median && line.v.some((x: number): boolean => x !== 0))
    throw new Error(
      "recentre: a family on its median line moves its origin along u only",
    );
  const { at }: { at: number[] } = humanConicSectionOffsets(layout);
  const values: number[][] = family.values.map(
    (row: readonly number[]): number[] => [...row],
  );
  layout.anchors.forEach(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
      if (anchor.kind !== "u" && anchor.kind !== "v") return;
      values[at[k]!] = values[at[k]!]!.map(
        (x: number, m: number): number => x - line.u[m]!,
      );
      if (anchor.mid !== true)
        values[at[k]! + 1] = values[at[k]! + 1]!.map(
          (x: number, m: number): number => x - line.v[m]!,
        );
    },
  );

  // The two families must read the same chain: admit both at every knot and halfway between neighbours.
  const stations: number[] = knots.flatMap((s: number, m: number): number[] =>
    m === 0 ? [s] : [(knots[m - 1]! + s) / 2, s],
  );
  function read(
    rows: readonly (readonly number[])[],
  ): (s: number) => number[] {
    const fields: IAutoMovieNaturalCubicSpline[] = rows.map(
      (row: readonly number[]): IAutoMovieNaturalCubicSpline =>
        AutoMovieEngineNaturalSpline.create(knots, row),
    );
    return (s: number): number[] =>
      fields.map((field: IAutoMovieNaturalCubicSpline): number =>
        AutoMovieEngineNaturalSpline.evaluate(field, s),
      );
  }
  const [before, after] = [read(family.values), read(values)];
  const [cu, cv] = [
    AutoMovieEngineNaturalSpline.create(knots, line.u),
    AutoMovieEngineNaturalSpline.create(knots, line.v),
  ];
  for (const s of stations) {
    const [old, own] = [before(s), after(s)];
    const [a, b] = [
      humanConicSectionResolve(old, layout).input,
      humanConicSectionResolve(own, layout).input,
    ];
    const move: AutoMovieVector2Tuple = [
      AutoMovieEngineNaturalSpline.evaluate(cu, s),
      AutoMovieEngineNaturalSpline.evaluate(cv, s),
    ];
    const same: boolean = a.points.every(
      (p: readonly number[], k: number): boolean => {
        const q: readonly number[] = b.points[k]!;
        const scale: number = Math.max(1, Math.abs(p[0]!), Math.abs(p[1]!));
        return (
          Math.abs(p[0]! - move[0] - q[0]!) <= 1e-9 * scale &&
          Math.abs(p[1]! - move[1] - q[1]!) <= 1e-9 * scale &&
          Math.abs(
            a.tangents[k]![0]! * b.tangents[k]![1]! -
              a.tangents[k]![1]! * b.tangents[k]![0]!,
          ) <=
            1e-9 *
              Math.hypot(...a.tangents[k]!) *
              Math.hypot(...b.tangents[k]!) &&
          a.tangents[k]![0]! * b.tangents[k]![0]! +
            a.tangents[k]![1]! * b.tangents[k]![1]! >
            0
        );
      },
    );
    if (!same)
      throw new Error(
        "recentre: the section at " +
          s +
          " is not the same chain about the new origin (an extreme changes side or a guide stands at its box bound)",
      );
    const fault: string | null = AutoMovieEngineViewChain.of(b).fault;
    if (fault !== null)
      throw new Error(
        "recentre: the section at " +
          s +
          " is not admitted about the new origin: " +
          fault,
      );
  }
  return values;
}
