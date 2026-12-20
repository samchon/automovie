import { AutoMovieCoreViewChain } from "@automovie/core";
import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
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
        AutoMovieGeometryNaturalSpline.create(knots, row),
    );
    return (s: number): number[] =>
      fields.map((field: IAutoMovieNaturalCubicSpline): number =>
        AutoMovieGeometryNaturalSpline.evaluate(field, s),
      );
  }
  const [before, after] = [read(family.values), read(values)];
  const [cu, cv] = [
    AutoMovieGeometryNaturalSpline.create(knots, line.u),
    AutoMovieGeometryNaturalSpline.create(knots, line.v),
  ];
  for (const s of stations) {
    const [old, own] = [before(s), after(s)];
    const [a, b] = [
      humanConicSectionResolve(old, layout).input,
      humanConicSectionResolve(own, layout).input,
    ];
    const move: AutoMovieVector2Tuple = [
      AutoMovieGeometryNaturalSpline.evaluate(cu, s),
      AutoMovieGeometryNaturalSpline.evaluate(cv, s),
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
    const fault: string | null = AutoMovieCoreViewChain.of(b).fault;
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
