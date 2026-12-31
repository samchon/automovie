import { PHONE_BUILD } from "../../internal/handheld-electronics/PHONE_BUILD";
import { AutoMovieArchetypePhone } from "../../templates/props/AutoMovieArchetypePhone";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";

/** The call, pocket-draw and selfie contacts of a smartphone. */
export const phoneCases: Readonly<Record<string, IArchetypeCase>> = {
  "phone-call-sites": {
    create: () => asPartCase("case", AutoMovieArchetypePhone.part({ model: "iphone16" }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      {
        name: "the earpiece lies at 92 percent of the case height on the front",
        read: { type: "distance", from: { at: {} }, to: { site: "earpiece" }, along: "y" },
        equals: { read: { type: "dimension", id: "height" }, times: PHONE_BUILD.earpiece.y },
      },
      {
        name: "the earpiece faces out of the front",
        read: { type: "angle", from: { site: "earpiece", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the microphone sits on the bottom edge and faces down and forward",
        read: { type: "distance", from: { at: {} }, to: { site: "microphone" }, along: "y" },
        equals: 0,
      },
      {
        name: "the microphone leans out of the bottom edge",
        read: { type: "angle", from: { site: "microphone", axis: "y" }, to: "y" },
        equals: 135,
        within: 1e-6,
      },
      {
        name: "the side button lies at 68 percent of the height on the right edge",
        read: { type: "distance", from: { at: {} }, to: { site: "sideButton" }, along: "y" },
        equals: { read: { type: "dimension", id: "height" }, times: PHONE_BUILD.sideButton.at },
      },
      {
        name: "the side button faces out of the right edge",
        read: { type: "angle", from: { site: "sideButton", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the top edge lies on the top of the case",
        read: { type: "distance", from: { parts: ["body"], align: { y: "max" } }, to: { site: "topEdge" }, along: "y" },
        equals: 0,
      },
      {
        name: "the top edge is pinched across the thickness",
        read: { type: "size", site: "topEdge", of: "aperture" },
        equals: { read: { type: "dimension", id: "thickness" } },
      },
      {
        name: "the selfie grip faces the back",
        read: { type: "angle", from: { site: "selfiePinch", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "phone-button-pressed": {
    create: () => asPartCase("case", AutoMovieArchetypePhone.part({ model: "iphone16" }), { seed: 1 }),
    state: (model) => ({
      sideButton: model.affordances.find(({ id }) => id === "sideButton")!.travel!,
    }),
    promises: [
      {
        name: "the side button reaches the end of its inward travel",
        read: { type: "travel", joint: "sideButton" },
        equals: { read: { type: "size", site: "sideButton", of: "travel" } },
      },
      {
        name: "the finger's place sinks into the edge with the button",
        read: { type: "distance", from: { parts: ["body"], align: { x: "max" } }, to: { site: "sideButtonPush" }, along: "x" },
        equals: { read: { type: "size", site: "sideButton", of: "travel" }, times: -1 },
      },
      {
        name: "the button travels 8 percent of the case thickness",
        read: { type: "size", site: "sideButton", of: "travel" },
        equals: { read: { type: "dimension", id: "thickness" }, times: PHONE_BUILD.sideButton.travel },
      },
    ],
  },
  "phone-button-past-its-stop": {
    create: () => asPartCase("case", AutoMovieArchetypePhone.part({ model: "iphone16" }), { seed: 1 }),
    state: (model) => ({
      sideButton: model.affordances.find(({ id }) => id === "sideButton")!.travel! * 2,
    }),
    faults: true,
  },
};
