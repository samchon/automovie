import { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndPromise } from "./internal/travelEndPromise";

const FILE = "src/executable/cases/earbudsCases.ts";
const REFERENCE = AutoMovieArchetypeEarbuds.REFERENCE;

const bud = (side: "left" | "right") =>
  AutoMovieArchetypeEarbuds.create({
    location: { file: FILE, line: 13, column: 3 },
    kind: "earbud",
    side,
    ...REFERENCE.earbud,
  });

const charging = (
  changes: Partial<
    Record<AutoMovieArchetypeEarbuds.CaseDimension, number>
  > = {},
) =>
  AutoMovieArchetypeEarbuds.create({
    location: { file: FILE, line: 25, column: 3 },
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
      travelEndPromise("lid"),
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
  "earbuds-chargingCase-lid-past-its-stop": {
    create: () => charging(),
    state: { lid: 120 },
    refused: true,
  },
  "earbuds-chargingCase-pockets-that-meet": {
    create: () => charging({ caseWidth: 0.05 }),
    refused: true,
  },
};
