import { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";

const R = AutoMovieArchetypeKitchenUtensil.REFERENCE;
/** What a cook needs of the six hand utensils. */
export const kitchenUtensilCases: Readonly<Record<string, IArchetypeCase>> = {
  "kitchen-utensil-peeler": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 9, column: 19 }, kind: "peeler", ...R.peeler }, 1),
    promises: [MASS_PROMISE],
  },
  "kitchen-utensil-grater": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 13, column: 19 }, kind: "grater", ...R.grater }, 1),
    promises: [MASS_PROMISE],
  },
  "kitchen-utensil-rolling-pin": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 17, column: 19 }, kind: "rollingPin", ...R.rollingPin }, 1),
    promises: [MASS_PROMISE],
  },
  "kitchen-utensil-spatula": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 21, column: 19 }, kind: "spatula", ...R.spatula }, 1),
    promises: [MASS_PROMISE],
  },
  "kitchen-utensil-whisk": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 25, column: 19 }, kind: "whisk", ...R.whisk }, 1),
    promises: [MASS_PROMISE],
  },
  "kitchen-utensil-tongs": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 29, column: 19 }, kind: "tongs", ...R.tongs }, 1),
    promises: [MASS_PROMISE],
  },
  "kitchen-utensil-peeler-head-narrower-than-handle": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 33, column: 19 }, kind: "peeler", ...R.peeler, headWidth: 0.01 }, 1),
    refused: true,
  },
  "kitchen-utensil-tongs-closed": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 37, column: 19 }, kind: "tongs", ...R.tongs }, 1),
    state: (model) => ({
      leftArm: model.affordances.find(({ id }) => id === "leftArm")!.travel!,
      rightArm: model.affordances.find(({ id }) => id === "rightArm")!.travel!,
    }),
    promises: [
      {
        name: "the left arm closes to its travel",
        read: { type: "travel", joint: "leftArm" },
        equals: { read: { type: "size", site: "leftArm", of: "travel" } },
      },
    ],
  },
};
