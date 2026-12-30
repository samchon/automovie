import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { paintedMark } from "../device-parts/paintedMark";
import { placeAt } from "../device-parts/placeAt";
import { roundedOutline } from "../device-parts/roundedOutline";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";
import { TABLET_BUILD } from "./TABLET_BUILD";
import { TABLET_COLORS } from "./TABLET_COLORS";
import { TABLET_MODELS } from "./TABLET_MODELS";
import { declareDeviceEdgeButton } from "./declareDeviceEdgeButton";
import { deviceOutline } from "./deviceOutline";
import { drawHandheldDevice } from "./drawHandheldDevice";

/**
 * An upright tablet with its `face` toward model `+Z`: a metal shell under one
 * plate of glass, a bezel round the display, a power key in the top edge and a
 * lens on the back. What the display shows belongs to the renderer.
 */
export function createTabletArchetype(
  params: AutoMovieArchetypeTablet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTablet.Affordance, Dimension> {
  const build = { ...TABLET_BUILD, ...params.build };
  const { display, lens, topButton } = build;
  const colors = { ...TABLET_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const face = scaled(0.5, thickness);
  const middle = scaled(0.5, height);
  const plate = scaled(build.glass, thickness);
  const shell = scaled(difference<never>(1, build.glass), thickness);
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
    topButton,
    { depth: shell, z: shellZ },
    { key: colors.key, plate: colors.shell },
  );
  const marks = [
    paintedMark<Dimension>(
      "display",
      "glass",
      "front",
      roundedOutline(
        scaled(display.width, width),
        scaled(display.height, height),
        scaled(display.corner, width),
      ),
      colors.display,
    ),
    paintedMark<Dimension>(
      "lensGlass",
      "body",
      "back",
      // A sheet on the back is seen from behind, so its `+X` is the model's `-X`.
      circleOutline(scaled(scaled<never>(0.5, lens.diameter), width), {
        x: scaled(scaled<never>(-1, lens.x), width),
        y: scaled(difference<never>(lens.y, 0.5), height),
      }),
      colors.lens,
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
    draw: drawHandheldDevice<AutoMovieArchetypeTablet.Dimension>(
      "tablet",
      HANDHELD_DEVICE_UNITS,
      TABLET_MODELS,
      params,
      seed,
    ),
    parts: [
      extrudedPart(
        "body",
        deviceOutline(build.corner, { "y-max": key }),
        shell,
        colors.shell,
      ),
      extrudedPart("glass", deviceOutline(build.corner), plate, colors.glass),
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
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: pressed,
        travel: scaled(topButton.travel, thickness),
        carries: ["topKey"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: middle },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: thickness,
        length: height,
      },
      {
        id: "face",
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
        id: "topButtonPush",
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

type Dimension = AutoMovieArchetypeTablet.Dimension;
