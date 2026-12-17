import { AutoMovieArchetypeDog } from "../../animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeCamel } from "../../animals/wildlife/AutoMovieArchetypeCamel";
import type { IArchetypeCase } from "./IArchetypeCase";

const COLLAR = {
  width: 0.02,
  thickness: 0.003,
  leadLength: 0.6,
  leadRadius: 0.004,
} as const;

/** A dog on a lead, a dog refused its nonpositive figures, and a camel's hump. */
export const domesticAnimalCases: Readonly<Record<string, IArchetypeCase>> = {
  "dog-pet-collar-lead": {
    create: () =>
      AutoMovieArchetypeDog.create(
        { mass: 22, cohort: "pet", collar: COLLAR },
        43,
      ),
    promises: [
      {
        name: "the lead is a contact the dog can be led by",
        read: { type: "distance", from: { at: {} }, to: { site: "lead" } },
        least: 0,
      },
      {
        name: "the lead is as long as the collar states",
        read: { type: "size", site: "lead", of: "length" },
        equals: 0.6,
        within: 1e-9,
      },
    ],
  },
  "dog-nonpositive-mass-refused": {
    create: () => AutoMovieArchetypeDog.create({ mass: 0 }, 43),
    refused: true,
  },
  "dog-nonpositive-collar-refused": {
    create: () =>
      AutoMovieArchetypeDog.create(
        {
          mass: 22,
          collar: { width: 0, thickness: 0, leadLength: 0, leadRadius: 0 },
        },
        43,
      ),
    refused: true,
  },
  "camel-hump-behind-the-back-centre": {
    create: () =>
      AutoMovieArchetypeCamel.create(
        { mass: 450, cohort: AutoMovieArchetypeCamel.REFERENCE.cohort },
        1,
      ),
    promises: [
      {
        name: "the hump's middle lies behind the back's centre",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["hump"] },
          along: "z",
        },
        most: 0,
      },
    ],
  },
};
