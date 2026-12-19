import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/**
 * Each kind's pull heights, the default first: 100 and 110 cm, tested in
 * Industrial Health 45(6):756-765, 2007
 * (https://www.jstage.jst.go.jp/article/indhealth/45/6/45_6_756/_article).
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
