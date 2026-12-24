import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

type Colors = Readonly<Record<AutoMovieArchetypeBag.Colored, string>>;

const CLOTH: Colors = {
  cover: "#b08d57",
  webbing: "#5a4630",
  trim: "#22262b",
  metal: "#8a8d91",
  forks: "#3d4a5c",
  pocket: "#a5834f",
};
const CASE: Colors = { ...CLOTH, cover: "#3d4a5c" };

/** Authored colors of each kind of bag; no product was matched. */
export const BAG_COLORS: Readonly<Record<AutoMovieArchetypeBag.Kind, Colors>> = {
  tote: CLOTH,
  backpack: CLOTH,
  suitcase: CASE,
  briefcase: CASE,
  toolbox: { ...CLOTH, cover: "#c8a020" },
  handbag: CLOTH,
  duffel: CLOTH,
};
