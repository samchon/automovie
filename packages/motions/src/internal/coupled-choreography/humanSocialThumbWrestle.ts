import type { IAutoMovieMotionHumanMutual } from "@automovie/interface";

/**
 * Thumb wrestling, first pass: the clasp of a handshake held through five
 * small pumps (the thumbs' own play is not staged yet). Five pumps at the
 * handshake's 2.43 Hz, about 2.1 s (Tagne et al. 2016; `handshake`), after
 * the clasp; a playful contest between friends or siblings.
 */
export const humanSocialThumbWrestle: IAutoMovieMotionHumanMutual<object, ThumbWrestle> =
  {
    name: "thumbWrestle",
    roles: ["one", "other"],
    act: (
      role: ThumbWrestleRole,
      _params: object,
      cast: Readonly<Record<CastEntryItem4, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => ({
      name: "handshake",
      params: { partner: role === "one" ? cast.other : cast.one, pumps: 5 },
    }),
  };

/**
 * The alternatives of `CastEntryItem4`'s site.
 */
type CastEntryItem4 = "one" | "other";

/**
 * The alternatives of `ThumbWrestleRole`'s site.
 */
type ThumbWrestleRole = "one" | "other";

/**
 * The alternatives of `ThumbWrestle`'s site.
 */
type ThumbWrestle = "one" | "other";
