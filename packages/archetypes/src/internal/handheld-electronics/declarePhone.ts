import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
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
  colors: Readonly<Record<AutoMovieArchetypePhone.Colored, string>>,
): IAutoMovieModelDeclaration<AutoMovieArchetypePhone.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const { display, earpiece, lens, sideButton, selfie } = build;
  const face = scaled(0.5, thickness);
  const plate = scaled(build.glass, thickness);
  const plateZ = difference(face, scaled(0.5, plate));
  const frame = scaled(difference<never>(1, scaled<never>(2, build.glass)), thickness);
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
    sideButton,
    { depth: frame, z: 0 },
    { key: colors.key, plate: colors.frame },
  );
  const receiver = roundedOutline<Dimension>(
    scaled(earpiece.width, width),
    scaled(earpiece.height, height),
    scaled(scaled<never>(earpiece.corner, earpiece.height), height),
    { x: 0, y: scaled(difference<never>(earpiece.y, 0.5), height) },
  );
  const lensRadius = scaled(scaled<never>(0.5, lens.diameter), width);
  const lensX = scaled(lens.x ?? 0, width);
  const marks = [
    paintedMark<Dimension>(
      "display",
      "glass",
      "front",
      roundedOutline(
        scaled(display.width, width),
        scaled(display.height, height),
        scaled(scaled<never>(build.corner, display.width), width),
      ),
      colors.display,
      [receiver],
    ),
    paintedMark<Dimension>(
      "earpieceMesh",
      "glass",
      "front",
      receiver,
      colors.earpiece,
    ),
    paintedMark<Dimension>(
      "microphonePort",
      "body",
      "underside",
      roundedOutline(
        scaled(build.microphone.width, width),
        scaled(build.microphone.depth, frame),
        scaled(scaled<never>(build.microphone.corner, build.microphone.depth), frame),
      ),
      colors.microphone,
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
      {
        ...extrudedPart("body", deviceOutline(build.corner, { "x-max": key }), frame, colors.frame),
        roughness: BLASTED,
      },
      { ...extrudedPart("glass", deviceOutline(build.corner), plate, colors.glass), roughness: POLISHED },
      {
        ...extrudedPart("back", deviceOutline(build.corner), plate, colors.back, [
          circleOutline(lensRadius, { x: lensX, y: scaled(difference<never>(lens.y, 0.5), height) }),
        ]),
        roughness: ETCHED,
      },
      // Its rim stands clear of the opening's flat sides.
      { ...roundPart("lensGlass", scaled(lens.glass, lensRadius), plate, colors.lens), roughness: POLISHED },
      ...key.parts.map((part) => ({ ...part, roughness: BLASTED })),
      ...marks.map(({ part }, index) => ({ ...part, roughness: index === 0 ? POLISHED : MESH })),
    ],
    connections: [
      placeAt("body", { y: middle }),
      placeAt("glass", { y: middle, z: plateZ }),
      placeAt("back", { y: middle, z: scaled(-1, plateZ) }),
      placeAt(
        "lensGlass",
        { x: lensX, y: scaled(lens.y, height), z: difference(plate, face) },
        undefined,
        { x: -90 },
      ),
      ...key.connections,
      ...marks.map(({ connection }) => connection),
    ],
    joints: [
      {
        id: "sideButton",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: pressed,
        travel: scaled(sideButton.travel, thickness),
        carries: ["sideKey"],
        rides: null,
      },
    ],
    sites: touching([
      ...declareDeviceGrips(build.hold),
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
          offset: { x: lensX, y: scaled(lens.y, height), z: scaled(-1, face) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
      },
      {
        id: "sideButtonPush",
        at: pressed,
        rides: "sideButton",
        width: scaled(sideButton.length, height),
        depth: scaled(sideButton.breadth, thickness),
      },
      {
        id: "earpiece",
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
        symmetry: "none",
        at: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: thickness,
        length: width,
      },
      {
        id: "selfiePinch",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: scaled(selfie.x, width), y: scaled(selfie.y, height) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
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

/** Bead-blasted aluminium of the frame and its key. This and the finishes below are estimates. */
const BLASTED: number = 0.45;

/** Polished glass, and the display behind it. */
const POLISHED: number = 0.05;

/** The matt glass of the back. */
const ETCHED: number = 0.4;

/** The openings of the receiver and the microphone. */
const MESH: number = 0.7;

type Dimension = AutoMovieArchetypePhone.Dimension;
