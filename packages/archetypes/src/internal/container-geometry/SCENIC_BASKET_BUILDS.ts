import type { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";

/** The build of each basket. All of it is authored: no basket was measured. */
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
    footColor: "#a87947",
    bodyColor: "#c49a61",
    lidColor: "#b58a50",
  },
  woodenFishBasket: {
    floorWidth: 0.62,
    wall: 0.12,
    floor: 0.1,
    floorColor: "#806342",
    panelColors: ["#a68752", "#967744"],
  },
};
