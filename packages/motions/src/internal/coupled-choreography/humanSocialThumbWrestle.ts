import type { IAutoMovieMotionHumanMutual } from "@automovie/interface";

import type { HumanMutualPairRole } from "./HumanMutualPairRole";

/**
 * Thumb wrestling, first pass: the clasp of a handshake held through five
 * small pumps (the thumbs' own play is not staged yet). Five pumps at the
 * handshake's 2.43 Hz, about 2.1 s (Tagne et al. 2016; `handshake`), after
 * the clasp; a playful contest between friends or siblings.
 */
export function humanSocialThumbWrestle(): IAutoMovieMotionHumanMutual<
  object,
  HumanMutualPairRole
> {
  return {
    name: "thumbWrestle",
    roles: ["one", "other"],
    act: (
      role: HumanMutualPairRole,
      _params: object,
      cast: Readonly<Record<HumanMutualPairRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => ({
      name: "handshake",
      params: { partner: role === "one" ? cast.other : cast.one, pumps: 5 },
    }),
  };
}
