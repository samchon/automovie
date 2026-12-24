import { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const { cello: C, bow: B } = AutoMovieArchetypeCello.REFERENCE;

type Kind = AutoMovieArchetypeCello.Kind;
type Changes = Partial<Record<AutoMovieArchetypeCello.Dimension, number>>;

const instrument = (kind: Kind, changes: Changes = {}) =>
  AutoMovieArchetypeCello.create({
    location: { file: "src/executable/cases/celloCases.ts", line: 16, column: 3 },
    kind,
    ...AutoMovieArchetypeCello.REFERENCE[kind],
    ...changes,
  });

const refusal = (
  kind: Kind,
  changes: Changes,
  reason: string,
): IArchetypeCase => ({
  create: () => instrument(kind, changes),
  refused: reason,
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
      facingPromise("upperBoutLeft", "x", 0),
      facingPromise("upperBoutRight", "x", 180),
      facingPromise("chestContact", "z", 180),
      ...placedAt("upperBoutLeft", {
        x: C.upperBout / 2,
        y: C.endpinLength + 0.79 * C.bodyLength,
      }),
      ...placedAt("chestContact", { x: 0, z: -FRONT }),
      ...placedAt("bridge", {
        x: 0,
        y: C.endpinLength + C.bodyLength - C.bodyStop,
        z: FRONT + C.bridgeHeight - 0.08 * C.stringSpacing,
      }),
      partReaches("belly", "x", "max", C.lowerBout / 2, 0.002),
      partReaches("belly", "y", "max", C.endpinLength + C.bodyLength, 0.002),
      partReaches("belly", "z", "max", FRONT),
      partReaches("bridge", "z", "min", FRONT),
      partReaches("nut", "y", "min", NUT_HEIGHT),
      ...STRINGS.map(ringsFreely),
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
    state: travelEndState("string1Peg"),
    promises: [travelPromise("string1Peg"), ringsFreely("string1")],
  },
  "cello-endpin-in": {
    create: () => instrument("cello"),
    state: travelEndState("endpinDraw"),
    promises: [
      ...placedAt("endpin", { y: 0.9 * C.endpinLength }),
      partReaches("belly", "y", "max", C.endpinLength + C.bodyLength, 0.002),
    ],
  },
  "cello-small": {
    create: () =>
      AutoMovieArchetypeCello.create({
        location: { file: "src/executable/cases/celloCases.ts", line: 118, column: 7 },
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
        mass: 3.2,
        build: { soundHole: { across: 0.34, width: 0.05, length: 0.18 } },
      }),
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
      AutoMovieArchetypeCello.create({
        location: { file: "src/executable/cases/celloCases.ts", line: 147, column: 7 },
        kind: "bow",
        length: 0.66,
        stickDiameter: 0.008,
        hairDrop: 0.018,
        frogLength: 0.05,
        mass: 0.07,
        build: { head: 1.5 },
      }),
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
      partReaches("hair", "x", "max", B.length / 2 - 1.2 * B.stickDiameter),
      {
        name: "the hair hangs clear of the stick",
        read: { type: "gap", from: ["hair"], to: ["stick"] },
        least: 0.015,
      },
    ],
  },
  "cello-waist-too-wide": refusal(
    "cello",
    { waist: 0.3 },
    "The waist is narrower than the upper bout.",
  ),
  "cello-narrow-lower-bout": refusal(
    "cello",
    { lowerBout: 0.3 },
    "The lower bout is the widest.",
  ),
  "cello-narrow-neck": refusal(
    "cello",
    { neckWidth: 0.03 },
    "Four strings fit over the neck.",
  ),
  "cello-wide-bridge": refusal(
    "cello",
    { stringSpacing: 0.02 },
    "The bridge stands between the sound holes.",
  ),
  "cello-bow-long-frog": refusal(
    "bow",
    { frogLength: 0.3 },
    "The frog is short beside the stick.",
  ),
  "cello-hair-on-cello": refusal("cello", { hairDrop: 0.02 }, OTHER_KIND_REASON),
};
