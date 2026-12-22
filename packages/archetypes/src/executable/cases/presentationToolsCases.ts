import { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const {
  whiteboardMarker: M,
  boardEraser: E,
  laserPointer: L,
} = AutoMovieArchetypePresentationTools.REFERENCE;

type Kind = AutoMovieArchetypePresentationTools.Kind;
type Changes = Partial<
  Record<AutoMovieArchetypePresentationTools.Dimension, number>
>;

const tool = (kind: Kind, changes: Changes = {}) =>
  AutoMovieArchetypePresentationTools.create({
    location: { file: "src/executable/cases/presentationToolsCases.ts", line: 22, column: 3 },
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
        partReaches("cap", "x", "min", M.length / 2),
        {
          name: "the capped tip touches no part of the cap",
          read: { type: "gap", from: ["tip"], to: ["cap", "capEnd"] },
          least: 0.001,
        },
      ],
    },
    "presentationTools-marker-uncapped": {
      create: () => tool("whiteboardMarker"),
      state: travelEndState("cap"),
      promises: [
        partReaches("cap", "x", "min", M.length / 2 + M.capLength),
        {
          name: "the drawn cap clears the tip",
          read: {
            type: "distance",
            from: { site: "tip" },
            to: { parts: ["cap"], align: { x: "min" } },
            along: "x",
          },
          least: 0.001,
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
    "presentationTools-short-cap": refusal(
      "whiteboardMarker",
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
