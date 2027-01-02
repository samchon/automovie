import { AutoMovieArchetypeCello } from "../../templates/music/AutoMovieArchetypeCello";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const { BUILD, BOW_BUILD } = AutoMovieArchetypeCello;
const { cello: C, bow: B } = AutoMovieArchetypeCello.REFERENCE;

type Kind = AutoMovieArchetypeCello.Kind;
type Changes = Partial<Record<Exclude<AutoMovieArchetypeCello.Dimension, "mass">, number>>;

const instrument = (kind: Kind, changes: Changes = {}) => {
  const { mass: kg, ...sizes } = AutoMovieArchetypeCello.REFERENCE[kind];
  return asPartCase(
    "cello",
    AutoMovieArchetypeCello.part({
      kind,
      ...sizes,
      ...changes,
      kg,
    } as AutoMovieArchetypeCello.IPartParams),
  );
};

const fault = (
  kind: Kind,
  changes: Record<string, number>,
  reason: string,
): IArchetypeCase => ({
  create: () => instrument(kind, changes as Changes),
  faults: reason,
});

const NUT_HEIGHT = C.endpinLength + C.bodyLength + C.neckLength;
const FRONT = C.bodyDepth / 2;

/** An open string touches only the bridge and the nut. */
const ringsFreely = (id: string): IArchetypePromise => ({
  name: `${id} runs clear of the fingerboard`,
  read: { type: "gap", from: [id], to: ["fingerboard"] },
  least: 0.001,
});

const STRINGS = ["string1", "string2", "string3", "string4"] as const;

/** What a cellist needs of the cello and bow. */
export const celloCases: Readonly<Record<string, IArchetypeCase>> = {
  "cello-rest": {
    create: () => instrument("cello"),
    promises: [
      RESTING_PROMISE,
      facingPromise("endpin", "y", 180),
      facingPromise("fingerboard", "z", 0),
      facingPromise("bridge", "z", 0),
      facingPromise("leftUpperBout", "x", 0),
      facingPromise("rightUpperBout", "x", 180),
      facingPromise("chestContact", "z", 180),
      ...placedAt("leftUpperBout", {
        x: C.upperBout / 2,
        y: C.endpinLength + (1 - BUILD.outline.upper) * C.bodyLength,
      }),
      ...placedAt("chestContact", { x: 0, z: -FRONT }),
      ...placedAt("bridge", {
        x: 0,
        y: C.endpinLength + C.bodyLength - C.bodyStop,
        z: FRONT + C.bridgeHeight,
      }),
      partReaches("belly", "x", "max", C.lowerBout / 2, 0.002),
      partReaches("belly", "y", "max", C.endpinLength + C.bodyLength, 0.002),
      partReaches("belly", "z", "max", FRONT),
      partReaches("bridge", "z", "min", FRONT),
      partReaches("nut", "y", "min", NUT_HEIGHT),
      ...STRINGS.map(ringsFreely),
      // An octave up lies in the middle of the open string.
      ...placedAt("string1Stop12", {
        x: 0.01485,
        y: NUT_HEIGHT - (C.bodyStop + C.neckLength) / 2,
        z: 0.11271,
      }),
      ...placedAt("string4Bow", {
        x: -0.017497826,
        y: NUT_HEIGHT - (C.bodyStop + C.neckLength + C.boardLength) / 2,
        z: 0.144862174,
      }),
      {
        name: "the strings lie side by side",
        read: { type: "gap", from: ["string2"], to: ["string3"] },
        least: 0.004,
      },
    ],
  },
  "cello-short-neck": {
    create: () => instrument("cello", { neckLength: 0.15, boardLength: 0.45 }),
    promises: STRINGS.map(ringsFreely),
  },
  "cello-peg-turned": {
    create: () => instrument("cello"),
    state: { string1Peg: 540 },
    promises: [
      { name: "the peg turns on past a whole turn", read: { type: "travel", joint: "string1Peg" }, equals: 540 },
      ringsFreely("string1"),
    ],
  },
  "cello-endpin-in": {
    create: () => instrument("cello"),
    state: travelEndState("endpinDraw"),
    promises: [
      ...placedAt("endpin", { y: BUILD.endpin.draw * C.endpinLength }),
      partReaches("belly", "y", "max", C.endpinLength + C.bodyLength, 0.002),
    ],
  },
  "cello-small": {
    create: () =>
      asPartCase(
        "cello",
        AutoMovieArchetypeCello.part({
          kind: "cello",
          bodyLength: 0.69,
          lowerBout: 0.4,
          waist: 0.21,
          upperBout: 0.31,
          bodyDepth: 0.11,
          bodyStop: 0.365,
          neckLength: 0.265,
          neckWidth: 0.042,
          endpinLength: 0.25,
          boardLength: 0.53,
          projection: 0.074,
          bridgeHeight: 0.083,
          stringSpacing: 0.0115,
          kg: 3.2,
          build: { soundHole: { across: 0.34, width: 0.05, length: 0.18 } },
        }),
      ),
    promises: [
      RESTING_PROMISE,
      partReaches("belly", "x", "max", 0.2, 0.002),
      partReaches("belly", "y", "max", 0.94, 0.002),
      partReaches("nut", "y", "min", 1.205),
      ...STRINGS.map(ringsFreely),
    ],
  },
  "cello-bow-short": {
    create: () =>
      asPartCase(
        "cello",
        AutoMovieArchetypeCello.part({
          kind: "bow",
          length: 0.66,
          stickDiameter: 0.008,
          hairDrop: 0.018,
          frogLength: 0.05,
          kg: 0.07,
          build: { head: 1.5 },
        }),
      ),
    state: travelEndState("screwTurn"),
    promises: [
      RESTING_PROMISE,
      travelPromise("screwTurn"),
      ...placedAt("tip", { x: 0.33 }),
      partReaches("hair", "x", "max", 0.318),
    ],
  },
  "cello-bow": {
    create: () => instrument("bow"),
    promises: [
      RESTING_PROMISE,
      facingPromise("hair", "y", 180),
      facingPromise("hairFrog", "y", 180),
      facingPromise("hairTip", "y", 180),
      {
        name: "the hair's two ends lie its length apart, the frog's end behind",
        read: {
          type: "distance",
          from: { site: "hairFrog" },
          to: { site: "hairTip" },
          along: "x",
        },
        equals: { read: { type: "size", site: "hair", of: "length" } },
      },
      facingPromise("grip", "y", 0),
      ...placedAt("tip", { x: B.length / 2 }),
      partReaches("screw", "x", "min", -B.length / 2),
      partReaches("hair", "x", "max", B.length / 2 - BOW_BUILD.head * B.stickDiameter),
      {
        name: "the hair hangs clear of the stick",
        read: { type: "gap", from: ["hair"], to: ["stick"] },
        least: 0.015,
      },
    ],
  },
  "cello-waist-too-wide": fault(
    "cello",
    { waist: 0.3 },
    "The waist is narrower than the upper bout.",
  ),
  "cello-narrow-lower-bout": fault(
    "cello",
    { lowerBout: 0.3 },
    "The waist is narrower than the lower bout.",
  ),
  "cello-narrow-neck": fault(
    "cello",
    { neckWidth: 0.024 },
    "Four strings fit over the neck.",
  ),
  "cello-wide-bridge": fault(
    "cello",
    { stringSpacing: 0.02 },
    "The bridge stands between the sound holes.",
  ),
  "cello-bow-long-frog": fault(
    "bow",
    { frogLength: 0.3 },
    "The winding ahead of the frog ends before the tip's head.",
  ),
  "cello-hair-on-cello": fault("cello", { hairDrop: 0.02 }, OTHER_KIND_REASON),
};
