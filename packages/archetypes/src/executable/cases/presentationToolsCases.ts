import { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { padPromises } from "./internal/padPromises";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const { REFERENCE } = AutoMovieArchetypePresentationTools;

type Kind = AutoMovieArchetypePresentationTools.Kind;
type Build = Partial<AutoMovieArchetypePresentationTools.IBuild>;
type Changes = Partial<
  Record<AutoMovieArchetypePresentationTools.Dimension, number>
> & { build?: Build };

/** A second set of sizes for each kind, an author's own. */
const OWN = {
  whiteboardMarker: { length: 0.14, diameter: 0.024, tipLength: 0.012, mass: 0.025 },
  whiteboardMarkerCap: { diameter: 0.024, tipLength: 0.012, capLength: 0.04, mass: 0.006 },
  boardEraser: { length: 0.12, width: 0.05, bodyHeight: 0.03, feltThickness: 0.006, mass: 0.05 },
  laserPointer: { length: 0.1, diameter: 0.018, buttonDiameter: 0.008, buttonTravel: 0.0015, mass: 0.06 },
} as const;

/** A second build: a thinner neck, a higher plate and the button at the middle. */
const OWN_BUILD: Build = {
  plug: 0.6,
  neck: 0.5,
  bore: 0.75,
  backing: 0.4,
  ridge: { length: 0.8, width: 0.6 },
  nose: 0.5,
  lens: { diameter: 0.4, length: 0.3 },
  button: 0,
};

const tool = (kind: Kind, changes: Changes = {}) =>
  AutoMovieArchetypePresentationTools.create({
    location: { file: "src/executable/cases/presentationToolsCases.ts", line: 43, column: 3 },
    kind,
    ...REFERENCE[kind],
    ...changes,
  });

const refusal = (
  kind: Kind,
  changes: Changes,
  reason: string,
): IArchetypeCase => ({
  create: () => tool(kind, changes),
  refused: reason,
});

/** The case of a kind at its reference and the one at the author's own sizes. */
const both = <K extends Kind>(
  name: string,
  kind: K,
  promises: (size: (typeof REFERENCE | typeof OWN)[K]) => readonly IArchetypePromise[],
): Readonly<Record<string, IArchetypeCase>> => ({
  [`presentationTools-${name}`]: {
    create: () => tool(kind),
    promises: promises(REFERENCE[kind]),
  },
  [`presentationTools-${name}-of-other-sizes`]: {
    create: () => tool(kind, { ...OWN[kind], build: OWN_BUILD }),
    promises: promises(OWN[kind]),
  },
});

/** How far the pointer's key stands out of the body, up or pressed. */
const proud = (name: string, metres: number): IArchetypePromise => ({
  name,
  read: {
    type: "distance",
    from: { parts: ["body"], align: { y: "max" } },
    to: { parts: ["thumbKey"], align: { y: "max" } },
    along: "y",
  },
  equals: metres,
  within: 1e-4,
});

/** What a hand and a board need of the presentation tools. */
export const presentationToolsCases: Readonly<Record<string, IArchetypeCase>> =
  {
    ...both("marker", "whiteboardMarker", (size) => [
      RESTING_PROMISE,
      MASS_PROMISE,
      facingPromise("tip", "x", 0),
      ...placedAt("tip", { x: size.length / 2 + size.tipLength }),
      facingPromise("frontSeat", "x", 0),
      facingPromise("rearSeat", "x", 180),
      ...placedAt("frontSeat", { x: size.length / 2 }),
      ...placedAt("rearSeat", { x: size.tipLength - size.length / 2 }),
      partReaches("plug", "x", "min", -size.length / 2),
      {
        name: "nothing stands before the tip",
        read: {
          type: "crossings",
          from: { site: "tip", offset: { y: 0.0005 } },
          to: { site: "tip", offset: { y: 0.1 } },
        },
        equals: 0,
      },
    ]),
    ...both("marker-cap", "whiteboardMarkerCap", (size) => [
      RESTING_PROMISE,
      MASS_PROMISE,
      facingPromise("grip", "y", 0),
      facingPromise("seat", "x", 0),
      ...placedAt("seat", { x: -size.capLength / 2 }),
      {
        name: "the cap is open over the whole tip",
        read: {
          type: "crossings",
          from: { site: "seat", offset: { y: -0.01 } },
          to: { site: "seat", offset: { y: size.tipLength } },
        },
        equals: 0,
      },
      {
        name: "the cap is closed at its other end",
        read: {
          type: "crossings",
          from: { site: "seat" },
          to: { site: "seat", offset: { y: 2 * size.capLength } },
        },
        least: 1,
      },
    ]),
    ...both("eraser", "boardEraser", (size) => [
      RESTING_PROMISE,
      MASS_PROMISE,
      facingPromise("feltFace", "y", 180),
      ...placedAt("feltFace", { y: 0 }),
      partReaches("felt", "x", "max", size.length / 2),
      partReaches("felt", "z", "max", size.width / 2),
      partReaches("ridge", "y", "max", size.feltThickness + size.bodyHeight),
    ]),
    ...both("pointer", "laserPointer", (size) => [
      RESTING_PROMISE,
      MASS_PROMISE,
      facingPromise("emitterAxis", "x", 0),
      facingPromise("thumbButton", "y", 0),
      partReaches("nose", "x", "max", size.length / 2),
      partReaches("body", "x", "min", -size.length / 2),
      {
        name: "the lens lies behind the edge of the nose",
        read: {
          type: "distance",
          from: { site: "emitterAxis" },
          to: { parts: ["nose"], align: { x: "max" } },
          along: "x",
        },
        least: 0.001,
      },
      proud("the button stands proud of the body", 1.5 * size.buttonTravel),
    ]),
    "presentationTools-pointer-pressed": {
      create: () => tool("laserPointer"),
      state: travelEndState("thumbButton"),
      promises: [
        ...padPromises("thumbButtonPad", "thumbKey", "y", "max"),
        proud(
          "the pressed button still stands proud of the body",
          0.5 * REFERENCE.laserPointer.buttonTravel,
        ),
      ],
    },
    "presentationTools-short-marker": refusal(
      "whiteboardMarker",
      { length: 0.015 },
      "The barrel is longer than its plug.",
    ),
    "presentationTools-short-cap": refusal(
      "whiteboardMarkerCap",
      { capLength: 0.009 },
      "The cap closes over the tip.",
    ),
    "presentationTools-narrow-cap": refusal(
      "whiteboardMarkerCap",
      { build: { bore: 0.65 } },
      "The cap goes on over the marker's neck.",
    ),
    "presentationTools-wide-ridge": refusal(
      "boardEraser",
      { build: { ridge: { length: 0.94, width: 1.3 } } },
      "ridge reaches",
    ),
    "presentationTools-deep-button": refusal(
      "laserPointer",
      { buttonTravel: 0.004 },
      "The button's travel stays inside the body.",
    ),
    "presentationTools-wide-button": refusal(
      "laserPointer",
      { buttonDiameter: 0.012 },
      "the y-min end of thumbKey reaches",
    ),
    "presentationTools-felt-on-marker": refusal(
      "whiteboardMarker",
      { feltThickness: 0.01 },
      OTHER_KIND_REASON,
    ),
  };
