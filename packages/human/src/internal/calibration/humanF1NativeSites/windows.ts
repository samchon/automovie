import type { IAutoMovieHumanConicSection } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";
import "../../../generation/AutoMovieHumanF1Placing";

import type { ISites } from "./ISites";
import type { IInput } from "./IInput";
import { runs } from "./runs";

export function windows(input: IInput): ISites["runs"] {
  const { trunk, arm, hand, leg } = input.body;
  const ends: number[] = runs(input).trunk;
  const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(trunk);
  function reach(s: number): number {
    if (s < trunk.knots[0]! || s > trunk.knots.at(-1)!) return 0;
    const chain: IAutoMovieHumanConicSection.IChain = AutoMovieHumanConicSection.resolve(
      read(s),
      trunk.layout,
    );
    return chain.guides.reduce((sum: number, k: number): number => sum + Math.hypot(chain.input.points[k]![0], chain.input.points[k]![1]), 0) / chain.guides.length;
  }
  return {
    trunk: [1, 2, 3].map((k: number): number =>
      Math.min(
        reach(ends[k]!),
        (ends[k]! - ends[k - 1]!) / 2,
        (ends[k + 1]! - ends[k]!) / 2,
      ),
    ),
    arm: [...arm.halves],
    hand: [...hand.halves],
    leg: [...leg.halves],
  };
}
