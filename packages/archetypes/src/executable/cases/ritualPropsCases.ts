import { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REF = AutoMovieArchetypeRitualProps.REFERENCE;
const FILE = "src/executable/cases/ritualPropsCases.ts";

/** What a sitter and a hand need of the cushion, mat, stick and burner. */
export const ritualPropsCases: Readonly<Record<string, IArchetypeCase>> = {
  "ritual-props-meditation-cushion-rest": {
    create: () => AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 12, column: 19 }, kind: "meditationCushion", ...REF.meditationCushion }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter", ["cushion"]),
      {
        name: "the seat is the cushion's height up",
        read: { type: "distance", from: { at: {} }, to: { site: "seatSurface" }, along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
      },
      {
        name: "the seat's front edge stands forward of the middle",
        read: { type: "distance", from: { at: {} }, to: { site: "seatSurface" }, along: "z" },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.4 },
      },
    ],
  },
  "ritual-props-meditation-cushion-foreign-dimension": {
    create: () => AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 29, column: 19 }, kind: "meditationCushion", ...REF.meditationCushion, ...REF.prayerMat }),
    refused: true,
  },
  "ritual-props-prayer-mat-rest": {
    create: () => AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 33, column: 19 }, kind: "prayerMat", ...REF.prayerMat }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width", ["mat"]),
      spanPromise("z", "length", ["mat"]),
      {
        name: "the palms rest beyond the knees",
        read: { type: "distance", from: { site: "kneeZone" }, to: { site: "palmZone" }, along: "z" },
        equals: {
          read: { type: "dimension", id: "palmDistance" },
          plus: { read: { type: "dimension", id: "kneeDistance" }, times: -1 },
        },
      },
      {
        name: "the forehead zone faces up",
        read: { type: "angle", from: { site: "foreheadZone", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "ritual-props-prayer-mat-forehead-off-the-mat": {
    create: () => AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 55, column: 19 }, kind: "prayerMat", ...REF.prayerMat, foreheadDistance: 1.2 }),
    refused: true,
  },
  "ritual-props-incense-stick-rest": {
    create: () => AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 59, column: 19 }, kind: "incenseStick", ...REF.incenseStick }),
    promises: [
      RESTING_PROMISE,
      {
        name: "the ember glows at the top of the stick",
        read: { type: "distance", from: { at: {} }, to: { site: "tip" }, along: "y" },
        equals: {
          read: { type: "dimension", id: "length" },
          plus: { read: { type: "dimension", id: "coatedDiameter" } },
        },
      },
      {
        name: "the hand pinches the middle of the bare end",
        read: { type: "distance", from: { at: {} }, to: { site: "grip" }, along: "y" },
        equals: { read: { type: "dimension", id: "bareLength" }, times: 0.5 },
      },
    ],
  },
  "ritual-props-incense-stick-bare-too-long": {
    create: () => AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 78, column: 19 }, kind: "incenseStick", ...REF.incenseStick, bareLength: 0.3 }),
    refused: true,
  },
  "ritual-props-incense-burner-rest": {
    create: () => AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 82, column: 19 }, kind: "incenseBurner", ...REF.incenseBurner }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter", ["wall"]),
      {
        name: "a stick is planted at the top of the ash",
        read: { type: "distance", from: { at: {} }, to: { site: "ashSocket" }, along: "y" },
        equals: {
          read: { type: "dimension", id: "footHeight" },
          plus: {
            read: { type: "dimension", id: "floorThickness" },
            plus: { read: { type: "dimension", id: "ashDepth" } },
          },
        },
      },
    ],
  },
  "ritual-props-incense-burner-bore-through-wall": {
    create: () => AutoMovieArchetypeRitualProps.create({ location: { file: FILE, line: 100, column: 19 }, kind: "incenseBurner", ...REF.incenseBurner, bore: 0.1 }),
    refused: true,
  },
};
