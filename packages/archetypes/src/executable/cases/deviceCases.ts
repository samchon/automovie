import { KEYBOARD_INPUTS } from "./internal/KEYBOARD_INPUTS";
import { AutoMovieArchetypeCamera } from "../../templates/props/AutoMovieArchetypeCamera";
import { AutoMovieArchetypeLaptop } from "../../templates/props/AutoMovieArchetypeLaptop";
import { AutoMovieArchetypePhone } from "../../templates/props/AutoMovieArchetypePhone";
import { AutoMovieArchetypeTablet } from "../../templates/props/AutoMovieArchetypeTablet";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

/**
 * A screen on a device's outside face reads upright: its normal leaves along
 * the face's own direction, it lies on the body's face, and its reading
 * direction points up the model.
 *
 * @param body The part whose face carries the screen.
 * @param face The model axis the face looks along, and the side of the body.
 */
function screenPromises(
  body: string,
  face: { axis: "x" | "y" | "z"; side: "min" | "max" },
): readonly IArchetypePromise[] {
  return [
    {
      name: "the screen lies on the body's outer face",
      read: {
        type: "distance",
        from: { site: "face" },
        to: { parts: [body], align: { [face.axis]: face.side } },
        along: face.axis,
      },
      equals: 0,
      within: 1e-9,
    },
    {
      name: "the screen's normal leaves the face along the model's axis",
      read: {
        type: "angle",
        from: { site: "face", axis: "y" },
        to: face.axis,
      },
      equals: face.side === "max" ? 0 : 180,
      within: 1e-6,
    },
    {
      name: "the screen reads upright: its top is the model's up",
      read: {
        type: "angle",
        from: { site: "face", axis: "z" },
        to: "y",
      },
      equals: 180,
      within: 1e-6,
    },
  ];
}

/**
 * The open laptop's screen is on its tilted lid: in the middle of the lid across
 * the face, and half the lid's thickness off its middle toward the typist. The lid's box
 * centre holds under the tilt, where the sides of a box square to the model do
 * not lie on the lid's faces.
 */
const LAPTOP_SCREEN: readonly IArchetypePromise[] = (
  ["x", "y", "z"] as const
).map(
  (axis): IArchetypePromise => ({
    name:
      axis === "y"
        ? "the screen is on the lid's face toward the typist"
        : `the screen is centred on the lid along its own ${axis}`,
    read: {
      type: "distance",
      from: { parts: ["lid"] },
      to: { site: "face" },
      along: { site: "face", axis },
    },
    ...(axis === "y"
      ? {
          equals: {
            read: {
              type: "extent",
              parts: ["lid"],
              along: { site: "face", axis: "y" },
            },
            times: 0.5,
          },
          within: 1e-9,
        }
      : { equals: 0, within: 1e-9 }),
  }),
);

/** The devices' cases. */
export const deviceCases: Readonly<Record<string, IArchetypeCase>> = {
  "device-phone-screen": {
    create: () => asPartCase("case", AutoMovieArchetypePhone.part({ }), { seed: 1 }),
    promises: screenPromises("glass", { axis: "z", side: "max" }),
  },
  "device-tablet-wifi-screen": {
    create: () => asPartCase("case", AutoMovieArchetypeTablet.part({ model: "wifi" }), { seed: 1 }),
    promises: screenPromises("glass", { axis: "z", side: "max" }),
  },
  "device-tablet-cellular-screen": {
    create: () => asPartCase("case", AutoMovieArchetypeTablet.part({ model: "cellular" }), { seed: 1 }),
    promises: screenPromises("glass", { axis: "z", side: "max" }),
  },
  "device-camera-grIII-screen": {
    create: () => asPartCase("case", AutoMovieArchetypeCamera.part({ model: "grIII" }), { seed: 1 }),
    promises: screenPromises("body", { axis: "z", side: "min" }),
  },
  "device-camera-x100vi-screen": {
    create: () => asPartCase("case", AutoMovieArchetypeCamera.part({ model: "x100vi" }), { seed: 1 }),
    promises: screenPromises("body", { axis: "z", side: "min" }),
  },
  "device-laptop-air13-screen": {
    create: () => asPartCase("case", AutoMovieArchetypeLaptop.part({ ...KEYBOARD_INPUTS.laptop, model: "air13" }), { seed: 1 }),
    state: { hinge: KEYBOARD_INPUTS.laptop.opening },
    promises: LAPTOP_SCREEN,
  },
  "device-laptop-air15-screen": {
    create: () => asPartCase("case", AutoMovieArchetypeLaptop.part({ ...KEYBOARD_INPUTS.laptop, model: "air15" }), { seed: 1 }),
    state: { hinge: KEYBOARD_INPUTS.laptop.opening },
    promises: LAPTOP_SCREEN,
  },
  "device-laptop-air13-closed": {
    create: () => AutoMovieArchetypeLaptop.part({ ...KEYBOARD_INPUTS.laptop, model: "air13" }),
    promises: [
      {
        name: "the closed screen lies on the deck's top, over its middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the closed screen is centred across the deck",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the closed screen is centred along the deck",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the lid's grasp lies at the deck's front edge",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "lid" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "depth" }, times: 0.5 },
        within: 1e-9,
      },
    ],
  },
  "device-laptop-air13-past-travel": {
    create: () => AutoMovieArchetypeLaptop.part({ ...KEYBOARD_INPUTS.laptop, model: "air13" }),
    state: { hinge: 111 },
    faults: "Coordinate outside travel on hinge",
  },
};
