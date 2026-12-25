import type { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";

/** The build of each basket. The sizes are estimates that an author can state over. */
export const SCENIC_BASKET_BUILDS: AutoMovieArchetypeScenicBasket.IBuilds = {
  coilBasket: {
    foot: 0.22,
    lid: 0.14,
    footWidth: 0.82,
    lidWidth: 0.88,
    wall: 0.07,
    floor: 0.2,
    roof: 0.35,
    coils: 8,
    groove: 0.03,
    lip: 0.06,
    slack: 0.03,
    lift: 0.25,
  },
  woodenFishBasket: {
    panels: 8,
    floorWidth: 0.62,
    wall: 0.12,
    floor: 0.1,
  },
};
