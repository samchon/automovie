import type {
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionMeeting,
} from "@automovie/interface";

/**
 * A fist bump between two people: both perform `fistBump`. With `window`,
 * film seconds, the fists meet no earlier than its `from` and part at its
 * `to` (`motionMeeting.IWindow`).
 */
export const humanSocialBump: IAutoMovieMotionHumanMutual<IBumpParams, Bump> = {
  name: "fistBump",
  roles: ["one", "other"],
  act: (
    role: BumpRole,
    params: IBumpParams,
    cast: Readonly<Record<CastEntryItem, string>>,
  ): IAutoMovieMotionHumanMutual.IAct => ({
    name: "fistBump",
    params: {
      partner: role === "one" ? cast.other : cast.one,
      ...(params?.window === undefined ? {} : { window: params.window }),
    },
  }),
};

/**
 * The alternatives of `CastEntryItem`'s site.
 */
type CastEntryItem = "one" | "other";

/**
 * The record of `IBumpParams`'s site.
 */
type IBumpParams = { window?: IAutoMovieMotionMeeting.IWindow };

/**
 * The alternatives of `BumpRole`'s site.
 */
type BumpRole = "one" | "other";

/**
 * The alternatives of `Bump`'s site.
 */
type Bump = "one" | "other";
