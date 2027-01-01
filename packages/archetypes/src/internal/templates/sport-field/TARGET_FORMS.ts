import type { AutoMovieArchetypeTarget } from "../../../templates/sport/field/AutoMovieArchetypeTarget";
import { TARGET_BOARD } from "./TARGET_BOARD";

export const TARGET_FORMS: Readonly<Record<AutoMovieArchetypeTarget.Kind, AutoMovieArchetypeTarget.IForm>> = {
  dartboard: {
    name: "dartboard", round: true, sectors: 20,
    rings: [
      { to: TARGET_BOARD(0.00635), colors: ["red"] },
      { to: TARGET_BOARD(0.0159), colors: ["green"] },
      { to: TARGET_BOARD(0.099), colors: ["dark", "light"] },
      { to: TARGET_BOARD(0.107), colors: ["red", "green"] },
      { to: TARGET_BOARD(0.162), colors: ["dark", "light"] },
      { to: 1, colors: ["red", "green"] },
    ],
    surround: true,
    numbers: { order: [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], height: 0.06, advance: 0.8, wire: 0.006 },
    stand: null, material: "composite",
  },
  archery: {
    name: "archery target", round: false, sectors: 0,
    rings: [{ to: 0.2, colors: ["gold"] }, { to: 0.4, colors: ["red"] }, { to: 0.6, colors: ["blue"] }, { to: 0.8, colors: ["black"] }, { to: 1, colors: ["white"] }],
    surround: false, numbers: null,
    stand: { apart: 0.7, thick: 0.05, back: 0.6, ledge: 0.04 }, material: "foam",
  },
};
