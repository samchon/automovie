import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypeTablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { paintedMark } from "../device-parts/paintedMark";
import { placeAt } from "../device-parts/placeAt";
import { roundedOutline } from "../device-parts/roundedOutline";
import { TABLET_BUILD } from "./TABLET_BUILD";
import { declareDeviceEdgeButton } from "./declareDeviceEdgeButton";
import { deviceOutline } from "./deviceOutline";
import { drawHandheldDevice } from "./drawHandheldDevice";

/**
 * An upright tablet with its `screen` facing model `+Z`: a metal shell under one
 * plate of glass, a bezel round the display, a power key in the top edge and a
 * lens on the back. What the display shows belongs to the renderer.
 */
export function createTabletArchetype(
  params: AutoMovieArchetypeTablet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTablet.Affordance, Dimension> {
  const build = { ...TABLET_BUILD, ...params.build };
  const { display, lens, topButton } = build;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const face = scaled(0.5, thickness);
  const middle = scaled(0.5, height);
  const plate = scaled(build.glass, thickness);
  const shell = scaled(1 - build.glass, thickness);
  const shellZ = scaled(-0.5, plate);
  const key = declareDeviceEdgeButton(
    "topKey",
    "y-max",
    scaled(topButton.at, width),
    {
      length: scaled(topButton.length, width),
      breadth: scaled(topButton.breadth, thickness),
      depth: scaled(topButton.depth, thickness),
      travel: scaled(topButton.travel, thickness),
    },
    { depth: shell, z: shellZ },
    { key: "#9ba0a7", plate: METAL },
  );
  const marks = [
    paintedMark<Dimension>(
      "display",
      "glass",
      "front",
      roundedOutline(
        scaled(display.width, width),
        scaled(display.height, height),
        scaled(0.5 * build.corner, width),
      ),
      "#0b1526",
    ),
    paintedMark<Dimension>(
      "lensGlass",
      "body",
      "back",
      // A sheet on the back is seen from behind, so its `+X` is the model's `-X`.
      circleOutline(scaled(lens.diameter / 2, width), {
        x: scaled(-lens.x, width),
        y: scaled(lens.y - 0.5, height),
      }),
      "#0a0f1c",
    ),
  ];
  const pressed = {
    part: "topKey",
    align: { y: "max" },
    facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "device",
    name: "tablet",
    draw: drawHandheldDevice("tablet", params, seed),
    parts: [
      extrudedPart(
        "body",
        deviceOutline(build.corner, { "y-max": key }),
        shell,
        METAL,
      ),
      extrudedPart("glass", deviceOutline(build.corner), plate, "#17191d"),
      ...key.parts,
      ...marks.map(({ part }) => part),
    ],
    connections: [
      placeAt("body", { y: middle, z: shellZ }),
      placeAt("glass", { y: middle, z: difference(face, scaled(0.5, plate)) }),
      ...key.connections,
      ...marks.map(({ connection }) => connection),
    ],
    joints: [
      {
        id: "topButton",
        kind: "button",
        at: pressed,
        travel: scaled(topButton.travel, thickness),
        carries: ["topKey"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: middle },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: thickness,
        length: height,
      },
      {
        id: "screen",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: middle, z: face },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(display.width, width),
        depth: scaled(display.height, height),
      },
      {
        id: "lens",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: {
            x: scaled(lens.x, width),
            y: scaled(lens.y, height),
            z: scaled(-1, face),
          },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
      },
      {
        id: "topButtonPad",
        kind: "surface",
        at: pressed,
        rides: "topButton",
        width: scaled(topButton.length, width),
        depth: scaled(topButton.breadth, thickness),
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

type Dimension = AutoMovieArchetypeDevice.Dimension;

const METAL = "#b4b8be";
