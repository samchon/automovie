import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";
import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import type { IHumanConicLoftResolver } from "../../conic/conic-loft/IHumanConicLoftResolver";
import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";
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
  // The side and arc constraints at one knot share the same casting origin.
  const frames: Map<number, IAutoMovieLoftSectionFrame> = new Map();
  for (const { knot } of places)
    if (!frames.has(knot)) frames.set(knot, axis.at(child.knots[knot]!));
  const cast: HumanRootCast = prepareHumanRootCast(
    parent,
    Array.from(
      frames.values(),
      (frame: IAutoMovieLoftSectionFrame): readonly number[] => frame.origin,
    ),
    resolver,
    phaseTimer,
  );
  const offsets: IAutoMovieHumanConicSection.IOffsetsResult =
    AutoMovieHumanConicSection.offsets(child.layout);
  let section: ReturnType<typeof AutoMovieHumanConicSection.prepare> | undefined;
  function resolve(
    fields: readonly number[],
  ): IAutoMovieHumanConicSection.IChain {
    section ??= AutoMovieHumanConicSection.prepare(child.layout);
    return section(fields);
  }
  const extremes: number[] = child.layout.anchors.flatMap(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): number[] =>
      anchor.kind === "u" || anchor.kind === "v" ? [k] : [],
  );
  const values: number[][] = child.values.map((row: number[]): number[] => [
    ...row,
  ]);
  for (const { knot, side, proud, arc } of places) {
    const frame: IAutoMovieLoftSectionFrame = frames.get(knot)!;
    function target(direction: AutoMovieVector3Tuple): number {
      const skin: number | null = cast(frame.origin, direction);
      if (skin === null)
        throw new Error(
          `root merge: ${child.name} knot ${knot} side ${side}${arc ? " arc" : ""} ` +
          `misses ${parent.name}`,
        );
      const reach: number = skin + proud;
      // Detects arithmetic overflow in the summed root-merge reach.
      if (reach <= 0 || reach === Infinity)
        throw new Error(
          `root merge: ${child.name} knot ${knot} side ${side}${arc ? " arc" : ""} ` +
          `has invalid reach ${reach} mm against ${parent.name}`,
        );
      return reach;
    }
    if (arc === true) {
      solveHumanRootShoulder(
        child,
        offsets,
        resolve,
        values,
        knot,
        side,
        frame,
        target,
      );
      continue;
    }
    const f: number = offsets.at[extremes[side]!]!;
    const u: number = values[f]![knot]!;
    const v: number = values[f + 1]![knot]!;
    const size: number = Math.hypot(u, v);
    const reach: number = target([
      (u * frame.u[0] + v * frame.v[0]) / size,
      (u * frame.u[1] + v * frame.v[1]) / size,
      (u * frame.u[2] + v * frame.v[2]) / size,
    ]);
    values[f]![knot] = (u * reach) / size;
    values[f + 1]![knot] = (v * reach) / size;
  }
  return { ...child, values };
}
