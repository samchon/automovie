import { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise }from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const FILE = "src/executable/cases/earbudsCases.ts";
const REFERENCE = AutoMovieArchetypeEarbuds.REFERENCE;

const bud = (
  side: "left" | "right",
  changes: Partial<typeof REFERENCE.earbud> = {},
) =>
  AutoMovieArchetypeEarbuds.create({
    location: { file: FILE, line: 17, column: 3 },
    kind: "earbud",
    side,
    ...REFERENCE.earbud,
    ...changes,
  });

const charging = (
  changes: Partial<
    Record<AutoMovieArchetypeEarbuds.CaseDimension, number>
  > = {},
) =>
  AutoMovieArchetypeEarbuds.create({
    location: { file: FILE, line: 30, column: 3 },
    kind: "chargingCase",
    ...REFERENCE.chargingCase,
    ...changes,
  });

/** What the earbuds and their charging case promise. */
export const earbudsCases: Readonly<Record<string, IArchetypeCase>> = {
  "earbuds-left": {
    create: () => bud("left"),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "stemLength", ["stem"]),
      facingPromise("earWear", "x", 180),
      facingPromise("touchTap", "x", 0),
      {
        name: "the ear tip sits on the head",
        read: { type: "gap", from: ["head"], to: ["tip"] },
        most: 0,
      },
    ],
  },
  "earbuds-right": {
    create: () => bud("right"),
    promises: [
      facingPromise("earWear", "x", 0),
      facingPromise("touchTap", "x", 180),
    ],
  },
  "earbuds-chargingCase": {
    create: () => charging(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "caseWidth"),
      spanPromise("y", "caseHeight"),
      spanPromise("z", "caseDepth"),
      facingPromise("lidPad", "z", 0),
      {
        name: "a thumb's pad finds the lid's front",
        read: {
          type: "distance",
          from: { site: "lidPad" },
          to: { parts: ["lidWall"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "nothing closes the pocket between its mouth and its floor",
        read: {
          type: "crossings",
          from: { site: "leftSlot", offset: { y: 0.001 } },
          to: { site: "leftSlot", offset: { y: -0.02 } },
          parts: ["floor", "baseWall", "deck"],
        },
        most: 0,
      },
    ],
  },
  "earbuds-chargingCase-open": {
    create: () => charging(),
    state: { lid: REFERENCE.chargingCase.lidAngle },
    promises: [
      travelPromise("lid"),
      facingPromise("lidPad", "z", REFERENCE.chargingCase.lidAngle),
      {
        name: "the open lid stands behind the pockets",
        read: {
          type: "distance",
          from: { site: "leftSlot" },
          to: { parts: ["lidWall", "lidTop"], align: { z: "max" } },
          along: "z",
        },
        most: 0,
      },
    ],
  },
  "earbuds-large": {
    create: () =>
      AutoMovieArchetypeEarbuds.create({
        location: { file: FILE, line: 117, column: 7 },
        kind: "earbud",
        side: "left",
        headDiameter: 0.02,
        tipDiameter: 0.012,
        stemDiameter: 0.007,
        stemLength: 0.03,
        mass: 0.008,
        build: { tip: { depth: 1, seat: 0.5, density: 0.3 } },
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "stemLength", ["stem"]),
      spanPromise("z", "headDiameter", ["head"]),
      {
        name: "the tip ends where its author drew it",
        read: { type: "distance", from: { at: {} }, to: { site: "earWear" }, along: "x" },
        equals: -0.019,
      },
    ],
  },
  "earbuds-chargingCase-large": {
    create: () =>
      AutoMovieArchetypeEarbuds.create({
        location: { file: FILE, line: 142, column: 7 },
        kind: "chargingCase",
        caseWidth: 0.09,
        caseHeight: 0.06,
        caseDepth: 0.03,
        lidHeight: 0.02,
        slotDiameter: 0.02,
        lidAngle: 90,
        mass: 0.06,
        build: { corner: 0.4 },
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "caseWidth"),
      spanPromise("y", "caseHeight"),
      {
        name: "the lid's flat front ends at its corners",
        read: { type: "size", site: "lidPad", of: "width" },
        equals: 0.066,
      },
    ],
  },
  "earbuds-chargingCase-lid-past-its-stop": {
    create: () => charging(),
    state: { lid: 120 },
    refused: "Coordinate outside travel on lid",
  },
  ...refusalCases((change: Partial<typeof REFERENCE.earbud>) => bud("left", change), {
    "earbuds-stem-past-its-head": [{ stemDiameter: 0.01 }, "The stem's end lies inside the round head."],
  }),
  ...refusalCases(charging, {
    "earbuds-chargingCase-lid-taller-than-base": [{ lidHeight: 0.025 }, "The base is at least as tall as the lid."],
    "earbuds-chargingCase-pockets-that-meet": [{ caseWidth: 0.05 }, "Both pockets lie apart and inside the case's walls."],
    "earbuds-chargingCase-pocket-through-its-wall": [{ caseDepth: 0.02 }, "A pocket lies between the front and back walls."],
  }),
};
