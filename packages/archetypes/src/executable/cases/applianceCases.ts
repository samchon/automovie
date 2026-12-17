import { AutoMovieArchetypeMicrowave } from "../../architecture/interior/AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRefrigerator } from "../../architecture/interior/AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeWashingMachine } from "../../architecture/interior/AutoMovieArchetypeWashingMachine";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The facts that make each appliance right beyond what every model keeps. */
export const applianceCases: Readonly<Record<string, IArchetypeCase>> = {
  "appliance-microwave-door-shut": {
    create: () => AutoMovieArchetypeMicrowave.create({}, 6),
    state: { door: 30 },
    refused: true,
  },
  "appliance-refrigerator-door": {
    create: () => AutoMovieArchetypeRefrigerator.create({}, 6),
    state: { fridgeDoor: 90 },
    promises: [
      {
        name: "the fridge door opens the maker's 90 degrees",
        read: { type: "size", site: "fridgeDoor", of: "travel" },
        equals: 90,
      },
      {
        name: "opened 90 degrees, the fridge door swings out by its width",
        read: {
          type: "distance",
          from: { site: "fridgeDoor" },
          to: { parts: ["fridgeDoor-leaf"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-3,
      },
    ],
  },
  "appliance-washing-machine-door": {
    create: () => AutoMovieArchetypeWashingMachine.create({}, 6),
    promises: [
      {
        name: "the washing machine's door opens the maker's 160 degrees",
        read: { type: "size", site: "door", of: "travel" },
        equals: 160,
      },
    ],
  },
};
