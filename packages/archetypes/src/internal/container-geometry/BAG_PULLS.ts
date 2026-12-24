import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/**
 * A wheeled suitcase's pull heights above the floor, metres.
 *
 * @reference Industrial Health 45(6):756-765, 2007,
 *   https://www.jstage.jst.go.jp/article/indhealth/45/6/45_6_756/_article: the
 *   100 and 110 cm handle heights its pulling trials compare.
 */
export const BAG_PULLS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBag.Kind,
      Readonly<
        Record<AutoMovieArchetypeBag.Pull, AutoMovieArchetypeBag.Figures>
      >
    >
  >
> = {
  suitcase: {
    pull100: { pullHeight: 1 },
    pull110: { pullHeight: 1.1 },
  },
};
