import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { paintedMark } from "../device-parts/paintedMark";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { declareDeviceEdgeButton } from "./declareDeviceEdgeButton";
import { declareDeviceGrips } from "./declareDeviceGrips";
import { deviceOutline } from "./deviceOutline";

/**
 * A metal frame between two plates of glass, standing on its bottom edge with
 * the front toward `+Z`: the display and the receiver on the front plate, the
 * lens in an opening of the rear one, and the wake key in the frame's right
 * edge. What the display shows belongs to the renderer.
 */
export function declarePhone(
  header: Pick<
    IAutoMovieModelDeclaration<string, Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  build: AutoMovieArchetypePhone.IBuild,
): IAutoMovieModelDeclaration<AutoMovieArchetypePhone.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const { display, earpiece, lens, sideButton, selfie } = build;
  const face = scaled(0.5, thickness);
  const plate = scaled(build.glass, thickness);
  const plateZ = difference(face, scaled(0.5, plate));
  const frame = scaled(1 - 2 * build.glass, thickness);
  const middle = scaled(0.5, height);
  const key = declareDeviceEdgeButton(
    "sideKey",
    "x-max",
    scaled(sideButton.at, height),
    {
      length: scaled(sideButton.length, height),
      breadth: scaled(sideButton.breadth, thickness),
      depth: scaled(sideButton.depth, thickness),
      travel: scaled(sideButton.travel, thickness),
    },
    { depth: frame, z: 0 },
    { key: "#8d9299", plate: METAL },
  );
  const receiver = roundedOutline<Dimension>(
    scaled(earpiece.width, width),
    scaled(earpiece.height, height),
    scaled(0.45 * earpiece.height, height),
    { x: 0, y: scaled(earpiece.y - 0.5, height) },
  );
  const lensRadius = scaled(lens.diameter / 2, width);
  const marks = [
    paintedMark<Dimension>(
      "display",
      "glass",
      "front",
      roundedOutline(
        scaled(display.width, width),
        scaled(display.height, height),
        scaled(build.corner * display.width, width),
      ),
      "#0b1526",
      [receiver],
    ),
    paintedMark<Dimension>(
      "earpieceMesh",
      "glass",
      "front",
      receiver,
      "#050506",
    ),
    paintedMark<Dimension>(
      "microphonePort",
      "body",
      "underside",
      roundedOutline(
        scaled(build.microphone.width, width),
        scaled(build.microphone.depth, frame),
        scaled(0.4 * build.microphone.depth, frame),
      ),
      "#0d0e10",
    ),
  ];
  const pressed = {
    part: "sideKey",
    align: { x: "max" },
    facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
  } as const;
  return {
    ...header,
    name: "smartphone",
    parts: [
      extrudedPart("body", deviceOutline(build.corner, { "x-max": key }), frame, METAL),
      extrudedPart("glass", deviceOutline(build.corner), plate, GLASS),
      extrudedPart("back", deviceOutline(build.corner), plate, "#2c2f33", [
        circleOutline(lensRadius, { x: 0, y: scaled(lens.y - 0.5, height) }),
      ]),
      // Its rim stands clear of the opening's flat sides.
      roundPart("lensGlass", scaled(0.94, lensRadius), plate, "#0a0f1c"),
      ...key.parts,
      ...marks.map(({ part }) => part),
    ],
    connections: [
      placeAt("body", { y: middle }),
      placeAt("glass", { y: middle, z: plateZ }),
      placeAt("back", { y: middle, z: scaled(-1, plateZ) }),
      placeAt(
        "lensGlass",
        { y: scaled(lens.y, height), z: difference(plate, face) },
        undefined,
        { x: -90 },
      ),
      ...key.connections,
      ...marks.map(({ connection }) => connection),
    ],
    joints: [
      {
        id: "sideButton",
        kind: "button",
        at: pressed,
        travel: scaled(sideButton.travel, thickness),
        carries: ["sideKey"],
        rides: null,
      },
    ],
    sites: touching([
      ...declareDeviceGrips(build.hold),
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
          offset: { y: scaled(lens.y, height), z: scaled(-1, face) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
      },
      {
        id: "sideButtonPad",
        kind: "surface",
        at: pressed,
        rides: "sideButton",
        width: scaled(sideButton.length, height),
        depth: scaled(sideButton.breadth, thickness),
      },
      {
        id: "earpiece",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: scaled(earpiece.y, height), z: face },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(earpiece.width, width),
        depth: scaled(earpiece.height, height),
      },
      {
        id: "microphone",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { z: face },
          facing: { out: { x: 0, y: -1, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(build.microphone.width, width),
        depth: scaled(build.microphone.depth, thickness),
      },
      {
        id: "topEdge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: width,
      },
      {
        id: "selfiePinch",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: scaled(selfie.x, width), y: scaled(selfie.y, height) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: thickness,
        length: scaled(selfie.length, height),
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
const METAL = "#6d7178";

const GLASS = "#17191d";
