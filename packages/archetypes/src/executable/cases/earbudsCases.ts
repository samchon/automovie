import { AutoMovieArchetypeEarbuds } from "../../templates/props/AutoMovieArchetypeEarbuds";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise }from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeEarbuds.REFERENCE;

const bud = (
  side: "left" | "right",
  changes: Partial<typeof REFERENCE.earbud> = {},
) =>
  AutoMovieArchetypeEarbuds.part({
    kind: "earbud",
    side,
    ...REFERENCE.earbud,
    ...changes,
    kg: changes.mass ?? REFERENCE.earbud.mass,
  });

const charging = (
  changes: Partial<
    Record<AutoMovieArchetypeEarbuds.CaseDimension, number>
  > = {},
) =>
  AutoMovieArchetypeEarbuds.part({
    kind: "chargingCase",
    ...REFERENCE.chargingCase,
    ...changes,
    kg: changes.mass ?? REFERENCE.chargingCase.mass,
  });

/** What the earbuds and their charging case promise. */
export const earbudsCases: Readonly<Record<string, IArchetypeCase>> = {
  "earbuds-left": {
    create: () => bud("left"),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "stemLength", ["stem"]),
      facingPromise("wear", "x", 180),
      facingPromise("touchPush", "x", 0),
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
      facingPromise("wear", "x", 0),
      facingPromise("touchPush", "x", 180),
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
      facingPromise("lidPush", "z", 0),
      {
        name: "a thumb's pad finds the lid's front",
        read: {
          type: "distance",
          from: { site: "lidPush" },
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
          from: { site: "leftMouth", offset: { y: 0.001 } },
          to: { site: "leftMouth", offset: { y: -0.02 } },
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
      facingPromise("lidPush", "z", REFERENCE.chargingCase.lidAngle),
      {
        name: "the open lid stands behind the pockets",
        read: {
          type: "distance",
          from: { site: "leftMouth" },
          to: { parts: ["lidWall", "lidTop"], align: { z: "max" } },
          along: "z",
        },
        most: 0,
      },
    ],
  },
  "earbuds-large": {
    create: () =>
      AutoMovieArchetypeEarbuds.part({
        kind: "earbud",
        side: "left",
        headDiameter: 0.02,
        tipDiameter: 0.012,
        stemDiameter: 0.007,
        stemLength: 0.03,
        kg: 0.008,
        build: { tip: { depth: 1, seat: 0.5, density: 0.3 } },
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "stemLength", ["stem"]),
      spanPromise("z", "headDiameter", ["head"]),
      {
        name: "the tip ends where its author drew it",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" }, along: "x" },
        equals: -0.019,
      },
    ],
  },
  "earbuds-chargingCase-large": {
    create: () =>
      AutoMovieArchetypeEarbuds.part({
        kind: "chargingCase",
        caseWidth: 0.09,
        caseHeight: 0.06,
        caseDepth: 0.03,
        lidHeight: 0.02,
        slotDiameter: 0.02,
        lidAngle: 90,
        kg: 0.06,
        build: { corner: 0.4 },
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "caseWidth"),
      spanPromise("y", "caseHeight"),
      {
        name: "the lid's flat front ends at its corners",
        read: { type: "size", site: "lidPush", of: "width" },
        equals: 0.066,
      },
    ],
  },
  "earbuds-chargingCase-lid-past-its-stop": {
    create: () => charging(),
    state: { lid: 120 },
    faults: "Coordinate outside travel on lid",
  },
  ...faultyCases((change: Partial<typeof REFERENCE.earbud>) => bud("left", change), {
    "earbuds-stem-past-its-head": [{ stemDiameter: 0.01 }, "The stem's end lies inside the round head."],
  }),
  ...faultyCases(charging, {
    "earbuds-chargingCase-all-lid": [{ caseHeight: 0.017 }, "The deck lies above the case's floor."],
    "earbuds-chargingCase-pockets-that-meet": [{ caseWidth: 0.05 }, "Both pockets lie apart and inside the case's walls."],
    "earbuds-chargingCase-pocket-through-its-wall": [{ caseDepth: 0.02 }, "A pocket lies between the front and back walls."],
  }),
};
