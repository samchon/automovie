import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";

/**
 * Each kind's models whole, width x depth x height:
 * SMÖRLING 36 x 20 x 3, GRILLTIDER 40 x 30 x 2 and SMULA 52 x 35 x 3 cm
 * (https://www.ikea.com/gb/en/p/smoerling-serving-tray-set-of-2-beech-10570660/,
 * https://www.ikea.com/gb/en/p/grilltider-serving-tray-stainless-steel-40615153/,
 * https://www.ikea.com/gb/en/p/smula-tray-transparent-40041131/); RISATORP 25
 * x 26 x 18 and 42 x 27 x 23 cm
 * (https://www.ikea.com/au/en/p/risatorp-basket-white-60480544/,
 * https://www.ikea.com/gb/en/p/risatorp-basket-white-20527633/).
 */
export const TRAY_MODELS: Readonly<{
  [K in AutoMovieArchetypeTray.Kind]: Readonly<
    Record<
      Exclude<AutoMovieArchetypeTray.IKindModels[K], "specimen">,
      AutoMovieArchetypeTray.Figures
    >
  >;
}> = {
  tray: {
    smorling: { width: 0.36, depth: 0.2, height: 0.03 },
    grilltider: { width: 0.4, depth: 0.3, height: 0.02 },
    smula: { width: 0.52, depth: 0.35, height: 0.03 },
  },
  basket: {
    risatorp25: { width: 0.25, depth: 0.26, height: 0.18 },
    risatorp42: { width: 0.42, depth: 0.27, height: 0.23 },
  },
};
