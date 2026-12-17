import type {
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGroup,
} from "@automovie/interface";

/** The gesture that shows each reaction. */
export const GROUP_REACTION_GESTURES: Readonly<
  Record<
    IAutoMovieMotionHumanGroup.IReaction["reaction"],
    Pick<IAutoMovieMotionHumanGesture.IParams, "kind" | "count">
  >
> = {
  cheer: { kind: "cheer", count: 1 },
  deject: { kind: "slump", count: 1 },
  startle: { kind: "shrug", count: 1 },
  brace: { kind: "stopPalm", count: 1 },
  applaud: { kind: "clap", count: 2 },
};
