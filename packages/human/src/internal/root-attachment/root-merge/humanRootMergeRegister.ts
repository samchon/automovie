import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";
import type { IHumanConicLoftResolver } from "../../conic/conic-loft/IHumanConicLoftResolver";
import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";
import type { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";
import type { HumanRootCast } from "./HumanRootCast";
import { prepareHumanRootCast } from "./prepareHumanRootCast";
import { solveHumanRootShoulder } from "./solveHumanRootShoulder";

/** Place the requested section extremes relative to the parent wall. */
export function humanRootMergeRegister(
  child: IAutoMovieHumanConicLoft.IFamily,
  parent: IAutoMovieHumanConicLoft.IFamily,
  places: readonly AutoMovieHumanRootMerge.IPlace[],
  resolver?: IHumanConicLoftResolver,
  phaseTimer?: IHumanConstructionPhaseTimer,
): IAutoMovieHumanConicLoft.IFamily {
  if (places.length === 0) return child;
  const axis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(child);
  const cast: HumanRootCast = prepareHumanRootCast(
    parent,
    places.map(
      ({ knot }: AutoMovieHumanRootMerge.IPlace): readonly number[] => axis.at(child.knots[knot]!).origin,
    ),
    resolver,
    phaseTimer,
  );
  const at: number[] = AutoMovieHumanConicSection.offsets(child.layout).at;
  const extremes: number[] = child.layout.anchors.flatMap(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): number[] =>
      anchor.kind === "u" || anchor.kind === "v" ? [k] : [],
  );
  const values: number[][] = child.values.map((row: number[]): number[] => [
    ...row,
  ]);
  for (const { knot, side, proud, arc } of places) {
    if (arc === true) {
      solveHumanRootShoulder(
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
