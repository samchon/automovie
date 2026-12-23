import { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { padPromises } from "./internal/padPromises";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const {
  whiteboardMarker: M,
  whiteboardMarkerCap: P,
  boardEraser: E,
  laserPointer: L,
} = AutoMovieArchetypePresentationTools.REFERENCE;

type Kind = AutoMovieArchetypePresentationTools.Kind;
type Changes = Partial<
  Record<AutoMovieArchetypePresentationTools.Dimension, number>
>;

const tool = (kind: Kind, changes: Changes = {}) =>
  AutoMovieArchetypePresentationTools.create({
    location: { file: "src/executable/cases/presentationToolsCases.ts", line: 24, column: 3 },
    kind,
    ...AutoMovieArchetypePresentationTools.REFERENCE[kind],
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

/** What a hand and a board need of the presentation tools. */
export const presentationToolsCases: Readonly<Record<string, IArchetypeCase>> =
  {
    "presentationTools-marker": {
      create: () => tool("whiteboardMarker"),
      promises: [
        RESTING_PROMISE,
        facingPromise("tip", "x", 0),
        ...placedAt("tip", { x: M.length / 2 + M.tipLength }),
        facingPromise("frontSeat", "x", 0),
        facingPromise("rearSeat", "x", 180),
        ...placedAt("frontSeat", { x: M.length / 2 }),
        ...placedAt("rearSeat", { x: M.tipLength - M.length / 2 }),
        partReaches("plug", "x", "min", -M.length / 2),
        {
          name: "nothing stands before the tip",
          read: {
            type: "crossings",
            from: { site: "tip", offset: { y: 0.0005 } },
            to: { site: "tip", offset: { y: 0.1 } },
          },
          equals: 0,
        },
      ],
    },
    "presentationTools-marker-cap": {
      create: () => tool("whiteboardMarkerCap"),
      promises: [
        RESTING_PROMISE,
        facingPromise("grip", "y", 0),
        facingPromise("seat", "x", 0),
        ...placedAt("seat", { x: -P.capLength / 2 }),
        {
          name: "the cap is open over the whole tip",
          read: {
            type: "crossings",
            from: { site: "seat", offset: { y: -0.01 } },
            to: { site: "seat", offset: { y: P.tipLength } },
          },
          equals: 0,
        },
        {
          name: "the cap is closed at its other end",
          read: {
            type: "crossings",
            from: { site: "seat" },
            to: { site: "seat", offset: { y: 2 * P.capLength } },
          },
          least: 1,
        },
      ],
    },
    "presentationTools-eraser": {
      create: () => tool("boardEraser"),
      promises: [
        RESTING_PROMISE,
        facingPromise("feltFace", "y", 180),
        ...placedAt("feltFace", { y: 0 }),
        partReaches("felt", "x", "max", E.length / 2),
        partReaches("felt", "z", "max", E.width / 2),
        partReaches("ridge", "y", "max", E.feltThickness + E.bodyHeight),
      ],
    },
    "presentationTools-pointer": {
      create: () => tool("laserPointer"),
      promises: [
        RESTING_PROMISE,
        facingPromise("emitterAxis", "x", 0),
        facingPromise("thumbButton", "y", 0),
        partReaches("nose", "x", "max", L.length / 2),
        partReaches("body", "x", "min", -L.length / 2),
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
        {
          name: "the button stands proud of the body",
          read: {
            type: "distance",
            from: { parts: ["body"], align: { y: "max" } },
            to: { parts: ["thumbKey"], align: { y: "max" } },
            along: "y",
          },
          equals: 1.5 * L.buttonTravel,
          within: 1e-4,
        },
      ],
    },
    "presentationTools-pointer-pressed": {
      create: () => tool("laserPointer"),
      state: travelEndState("thumbButton"),
      promises: [
        ...padPromises("thumbButtonPad", "thumbKey", "y", "max"),
        {
          name: "the pressed button still stands proud of the body",
          read: {
            type: "distance",
            from: { parts: ["body"], align: { y: "max" } },
            to: { parts: ["thumbKey"], align: { y: "max" } },
            along: "y",
          },
          equals: 0.5 * L.buttonTravel,
          within: 1e-4,
        },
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
    "presentationTools-deep-button": refusal(
      "laserPointer",
      { buttonTravel: 0.004 },
      "The button's travel stays inside the body.",
    ),
    "presentationTools-wide-button": refusal(
      "laserPointer",
      { buttonDiameter: 0.012 },
      "The button lies on the round of the body.",
    ),
    "presentationTools-felt-on-marker": refusal(
      "whiteboardMarker",
      { feltThickness: 0.01 },
      OTHER_KIND_REASON,
    ),
  };
