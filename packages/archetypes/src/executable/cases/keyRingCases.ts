import { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const K = AutoMovieArchetypeKeyRing.REFERENCE;

type Changes = Partial<
  Omit<AutoMovieArchetypeKeyRing.IParams, "location" | "id">
>;

const bunch = (changes: Changes = {}) =>
  AutoMovieArchetypeKeyRing.create({
    location: { file: "src/executable/cases/keyRingCases.ts", line: 16, column: 3 },
    ...K,
    keyCount: 3,
    ...changes,
  });

const refusal = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => bunch(changes),
  refused: reason,
});

/** Two long keys of an author's own, short in the bow, each size stated. */
const OWN = {
  ringDiameter: 0.035,
  wireDiameter: 0.0018,
  keyLength: 0.07,
  keyWidth: 0.026,
  keyThickness: 0.0022,
  bowLength: 0.02,
  holeDiameter: 0.007,
  holeSetback: 0.003,
  bladeWidth: 0.008,
  keyStep: 30,
  swingTravel: 45,
  keyCount: 2,
  mass: 0.03,
} as const;
/** From the wire a key hangs on to the tip of its blade. */
const LEVER = K.keyLength - 0.08 * K.keyWidth;
const SWUNG = LEVER * Math.sin((K.swingTravel * Math.PI) / 180);

const hangsOnWire = (index: number): IArchetypePromise => ({
  name: `key ${index} hangs on the wire`,
  read: { type: "gap", from: ["ring"], to: [`key${index}Bow`] },
  most: 5e-4,
});

/** Neighbouring keys keep clear of each other. */
const apart = (index: number): IArchetypePromise => ({
  name: `keys ${index} and ${index + 1} hang side by side`,
  read: {
    type: "gap",
    from: [`key${index}Bow`, `key${index}Blade`],
    to: [`key${index + 1}Bow`, `key${index + 1}Blade`],
  },
  least: 1e-4,
});

/** What a finger and a lock need of the key ring. */
export const keyRingCases: Readonly<Record<string, IArchetypeCase>> = {
  "keyRing-rest": {
    create: () => bunch(),
    promises: [
      RESTING_PROMISE,
      facingPromise("ringLoop", "z", 0),
      {
        name: "an adult's index finger passes the ring",
        read: { type: "size", site: "ringLoop", of: "radius" },
        least: 0.011,
      },
      hangsOnWire(0),
      hangsOnWire(1),
      hangsOnWire(2),
      apart(0),
      apart(1),
      ...placedAt("keyBlade", { z: 0 }),
      {
        name: "the blade runs in line with the bow",
        read: {
          type: "angle",
          from: { from: { site: "keyBow" }, to: { site: "keyBlade" } },
          to: { site: "keyBlade", axis: "y" },
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "keyRing-one-key": {
    create: () => bunch({ keyCount: 1 }),
    promises: [
      RESTING_PROMISE,
      facingPromise("keyBlade", "y", 180),
      hangsOnWire(0),
    ],
  },
  "keyRing-first-swung": {
    create: () => bunch(),
    state: travelEndState("key0"),
    promises: placedAt("keyBlade", { z: -SWUNG }),
  },
  "keyRing-first-swung-back": {
    create: () => bunch(),
    state: travelEndState("key0", "reverse"),
    promises: placedAt("keyBlade", { z: SWUNG }),
  },
  "keyRing-last-swung": {
    create: () => bunch(),
    state: travelEndState("key2"),
    promises: [
      ...placedAt("keyBlade", { z: 0 }),
      {
        name: "the last key swings out alone",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["key2Blade"], align: { z: "min" } },
          along: "z",
        },
        most: -0.9 * SWUNG,
      },
    ],
  },
  "keyRing-blade-inside-bow": refusal(
    { keyLength: 0.03 },
    "The blade reaches out of the bow.",
  ),
  "keyRing-wire-too-thick": refusal(
    { wireDiameter: 0.007 },
    "The wire passes the hole of each bow.",
  ),
  "keyRing-more-than-one-turn": refusal(
    { keyCount: 19 },
    "The keys share one turn of the ring.",
  ),
  "keyRing-keys-crowded": refusal(
    { keyThickness: 0.004 },
    "key0Bow enters",
  ),
  "keyRing-swing-too-wide-for-its-step": refusal(
    { keyStep: 12 },
    "key0Bow enters",
  ),
  "keyRing-hole-wider-than-bow": refusal(
    { holeDiameter: 0.021 },
    "The bow closes round its hole.",
  ),
  "keyRing-bow-too-short": refusal(
    { bowLength: 0.012 },
    "The bow is long enough for its round corners.",
  ),
  "keyRing-own-sizes": {
    create: () =>
      AutoMovieArchetypeKeyRing.create({
        location: { file: "src/executable/cases/keyRingCases.ts", line: 16, column: 3 },
        ...OWN,
      }),
    state: travelEndState({ key0: "travel", key1: "travel" }),
    promises: [
      {
        name: "the blade's tip is the key's length less the metal behind its hole from the wire",
        read: { type: "distance", from: { site: "key0" }, to: { site: "keyBlade" } },
        equals: OWN.keyLength - OWN.holeSetback,
      },
      apart(0),
      {
        name: "the pinch is as long as the solid of the bow",
        read: { type: "size", site: "keyBow", of: "length" },
        equals: OWN.bowLength - OWN.holeSetback - OWN.holeDiameter,
      },
    ],
  },
};
