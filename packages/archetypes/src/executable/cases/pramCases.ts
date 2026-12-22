import { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import type { IArchetypeCase } from "./IArchetypeCase";
import { PRAM_INPUTS } from "./internal/PRAM_INPUTS";

/** A pram drawn at seeds 1 and 5: its drawn length and handle height hold on the model. */
function pram(seed: number): Readonly<Record<string, IArchetypeCase>> {
  return {
    [`pram-seed-${seed}`]: {
      create: () =>
        AutoMovieArchetypePram.create(
          {
            location: { file: "src/executable/cases/pramCases.ts", line: 10, column: 9 },
            ...PRAM_INPUTS,
          },
          seed,
        ),
      promises: [
        {
          name: "the push bar stands the drawn length behind the front wheels' axle",
          read: {
            type: "distance",
            from: { site: "handle" },
            to: { parts: ["frontLeftWheel"] },
            along: "z",
          },
          equals: { read: { type: "dimension", id: "length" } },
        },
        {
          name: "the push bar stands at the drawn handle height",
          read: {
            type: "distance",
            from: { at: {} },
            to: { site: "handle" },
            along: "y",
          },
          equals: { read: { type: "dimension", id: "handleHeight" } },
        },
      ],
    },
  };
}

/** The pram's two drawn figures that the handle must meet. */
export const pramCases: Readonly<Record<string, IArchetypeCase>> = {
  ...pram(1),
  ...pram(5),
  "pram-brake-pressed": {
    create: () =>
      AutoMovieArchetypePram.create({
        location: { file: "src/executable/cases/pramCases.ts", line: 50, column: 7 },
        ...PRAM_INPUTS,
        brake: { travel: 25, pedalLength: 0.08, pedalWidth: 0.07 },
      }, 1),
    state: { brake: 25 },
    promises: [
      {
        name: "the pressed pedal lies below the axle",
        read: {
          type: "distance",
          from: { site: "brakePedal" },
          to: { parts: ["backAxle"] },
          along: "y",
        },
        least: 0.005,
      },
    ],
  },
};
