import type { IAutoMovieMotionHumanMutual } from "@automovie/interface";

/**
 * Rock, paper, scissors: both players pump a fist three times on one start
 * (first pass: each performs `shakeFist` three times; the shared count is the
 * common start, and the throw's hand shape is not set). Three fist pumps on
 * one start; the pump's period is the `shakeFist` law's (provisional, missing
 * a source); settling a choice between two people.
 */
export const humanSocialRockPaperScissors: IAutoMovieMotionHumanMutual<
  object,
  RockPaperScissors
> = {
  name: "rockPaperScissors",
  roles: ["one", "other"],
  act: (): IAutoMovieMotionHumanMutual.IAct => ({
    name: "shakeFist",
    params: { count: 3 },
  }),
};

/**
 * The alternatives of `RockPaperScissors`'s site.
 */
type RockPaperScissors = "one" | "other";
