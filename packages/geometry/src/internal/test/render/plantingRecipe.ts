import type { IAutoMoviePlantingDomain } from "@automovie/interface";

/**
 * Build the original fern recipe with dyadic lengths and declared branch/organ
 * budgets, whose growth draws nothing from its seed: a metre of trunk that bears two
 * limbs of half its size at 45 degrees, one at its middle toward `+X` and one at its
 * tip toward `-X`, over three rounds. Overrides replace fields shallowly.
 */
export function plantingRecipe(
  overrides: Partial<IAutoMoviePlantingDomain> = {},
): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "fern",
    units: "meter",
    growth: {
      seed: 20_260_810,
      first: "trunk",
      radius: 0.0625,
      rounds: 3,
      age: { stage: 1, onset: 0.25 },
      limbs: {
        trunk: {
          length: 1,
          taper: 0.5,
          gnarl: 0,
          twist: 0,
          sections: 1,
          bears: [
            { id: "a", limb: "trunk", start: 0.5, angle: 45, size: 0.5, around: { from: 90, step: 0 } },
            { id: "b", limb: "trunk", start: 1, angle: 45, size: 0.5, around: { from: -90, step: 0 } },
          ],
        },
      },
    },
    organs: [],
    budget: { maxBranches: 64, maxOrgans: 512 },
    ...overrides,
  };
}
