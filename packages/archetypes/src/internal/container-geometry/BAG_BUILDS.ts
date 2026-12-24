import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { BAG_FORK } from "./BAG_FORK";
import { BAG_WALL } from "./BAG_WALL";

const SHARED: Omit<
  AutoMovieArchetypeBag.IBuild,
  "wall" | "opening" | "coverColor"
> = {
  seam: 0.8,
  pull: { rise: 0.02, inset: 0.03, reach: 0.4, post: 0.008 },
  straps: { apart: 0.5, low: 0.15, high: 0.95 },
  loops: { handle: 0.4, strap: 0.3, post: 0.5 },
  zip: { radius: 0.003, reach: 0.8 },
  pocket: { width: 0.7, height: 0.35, top: 0.6 },
  fork: BAG_FORK,
  webbingColor: "#5a4630",
  trimColor: "#22262b",
  metalColor: "#8a8d91",
  forkColor: "#3d4a5c",
  pocketColor: "#a5834f",
};
const CLOTH: string = "#b08d57";
const CASE: string = "#3d4a5c";

/** The build of each kind of bag. All of it is authored: none was measured. */
export const BAG_BUILDS: Readonly<
  Record<AutoMovieArchetypeBag.Kind, AutoMovieArchetypeBag.IBuild>
> = {
  tote: { ...SHARED, wall: BAG_WALL, opening: 0, coverColor: CLOTH },
  backpack: { ...SHARED, wall: 0.003, opening: 170, coverColor: CLOTH },
  suitcase: { ...SHARED, wall: 0.003, opening: 170, coverColor: CASE },
  briefcase: { ...SHARED, wall: 0.003, opening: 170, coverColor: CASE },
  toolbox: { ...SHARED, wall: 0.002, opening: 110, coverColor: "#c8a020" },
  handbag: { ...SHARED, wall: 0.002, opening: 110, coverColor: CLOTH },
  duffel: { ...SHARED, wall: 0.002, opening: 110, coverColor: CLOTH },
};
