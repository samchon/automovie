import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypeCase } from "./IArchetypeCase";
import { CAR_INPUTS } from "./internal/CAR_INPUTS";

/** A sedan with a manual cockpit: rim grips, mirrors, levers and straps. */
export const carCockpitCases: Readonly<Record<string, IArchetypeCase>> = {
  "car-cockpit-manual": {
    create: () => AutoMovieArchetypeCar.create({ location: { file: "src/executable/cases/carCockpitCases.ts", line: 8, column: 19 }, ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla", cockpit: { transmission: "manual" } }, 7),
    promises: [
      {
        name: "the two rim grips stand a steering diameter apart",
        read: {
          type: "distance",
          from: { site: "leftSteeringGrip" },
          to: { site: "rightSteeringGrip" },
        },
        equals: 0.37,
        within: 1e-9,
      },
      {
        name: "the gear knob stands above the console",
        read: {
          type: "distance",
          from: { parts: ["console"], align: { y: "max" } },
          to: { site: "gearKnob" },
          along: "y",
        },
        least: 0.1,
      },
      {
        name: "the rear-view mirror is above the driver's seat",
        read: {
          type: "distance",
          from: { site: "driverSeat" },
          to: { site: "rearviewMirror" },
          along: "y",
        },
        least: 0.5,
      },
    ],
  },
};
