import { impactBottle } from "./internal/impactBottle";
import { MUG_INPUTS } from "./internal/MUG_INPUTS";
import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * The models that break at a calibrated energy. `modelReaders.test.ts` holds
 * what the pieces conserve.
 */
export const breakageCases: Readonly<Record<string, IArchetypeCase>> = {
  "breakage-beer-bottle-empty": {
    create: () =>
      AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/cases/breakageCases.ts", line: 13, column: 7 },  ...impactBottle(0) }),
    promises: [
      {
        name: "an empty bottle holds at 39 J",
        read: { type: "fragments", energy: 39 },
        equals: 0,
      },
      {
        name: "an empty bottle's body breaks off whole at 40 J",
        read: { type: "fragments", energy: 40 },
        equals: 1,
      },
    ],
  },
  "breakage-beer-bottle-full": {
    create: () =>
      AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/cases/breakageCases.ts", line: 29, column: 7 },  ...impactBottle(1) }),
    promises: [
      {
        name: "a full bottle holds at 29 J",
        read: { type: "fragments", energy: 29 },
        equals: 0,
      },
      {
        name: "a full bottle's body breaks off whole at 30 J",
        read: { type: "fragments", energy: 30 },
        equals: 1,
      },
    ],
  },
  "breakage-beer-bottle-undeclared-fill": {
    create: () =>
      AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/cases/breakageCases.ts", line: 45, column: 7 },  ...impactBottle(0.5) }),
    promises: [
      {
        name: "a fill with no calibrated energy never breaks",
        read: { type: "fragments", energy: 1000 },
        equals: 0,
      },
    ],
  },
  "breakage-mug": {
    create: () => AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/cases/breakageCases.ts", line: 55, column: 19 },  ...MUG_INPUTS }),
    promises: [
      {
        name: "a mug declares no break and never breaks",
        read: { type: "fragments", energy: 1000 },
        equals: 0,
      },
    ],
  },
  "breakage-door-hinged": {
    create: () => AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/breakageCases.ts", line: 64, column: 19 },  hinge: "right", hardware: "lever", kind: "hinged" }, 31),
    promises: [
      {
        name: "the hinged door holds at 79 J",
        read: { type: "fragments", energy: 79 },
        equals: 0,
      },
      {
        name: "the leaf separates at 80 J",
        read: { type: "fragments", energy: 80 },
        least: 1,
      },
    ],
  },
};
