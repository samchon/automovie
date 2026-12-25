import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { extrudedPart } from "../device-parts/extrudedPart";
import { paintedMark } from "../device-parts/paintedMark";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { roundPart } from "../device-parts/roundPart";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";
import { RADIO_BUILD } from "./RADIO_BUILD";
import { RADIO_MODELS } from "./RADIO_MODELS";
import { declareDeviceEdgeButton } from "./declareDeviceEdgeButton";
import { deviceOutline } from "./deviceOutline";
import { drawHandheldDevice } from "./drawHandheldDevice";
import { RADIO_COLORS } from "./RADIO_COLORS";

/**
 * An upright two-way radio with its `speaker` facing model `+Z`: a slotted front
 * plate on the case, a talk key in the `-X` edge, and the antenna and two turning
 * knobs on top, over the height the maker gives the case.
 */
export function createRadioArchetype(
  params: AutoMovieArchetypeRadio.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRadio.Affordance, Dimension> {
  const build = { ...RADIO_BUILD, ...params.build };
  const { antenna, grille, pointer, talk } = build;
  const colors = { ...RADIO_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const face = scaled(0.5, thickness);
  const middle = scaled(0.5, height);
  const plate = scaled(build.face, thickness);
  const shell = scaled(1 - build.face, thickness);
  const shellZ = scaled(-0.5, plate);
  const key = declareDeviceEdgeButton(
    "talkKey",
    "x-min",
    scaled(talk.at, height),
    {
      length: scaled(talk.length, height),
      breadth: scaled(talk.breadth, thickness),
      depth: scaled(talk.depth, thickness),
      travel: scaled(talk.travel, thickness),
    },
    talk,
    { depth: shell, z: shellZ },
    { key: colors.key, plate: colors.case },
  );
  const knobs = (["volume", "channel"] as const).map((id) => ({
    id,
    ...build[id],
    // A line from the middle to the rim shows how far the knob is turned.
    pointer: paintedMark<Dimension>(
      `${id}Pointer`,
      `${id}Knob`,
      "top",
      rectangleOutline(
        scaled(pointer.width * build[id].diameter, width),
        scaled(pointer.length * build[id].diameter, width),
        { x: 0, y: scaled(pointer.y * build[id].diameter, width) },
      ),
      colors.pointer,
    ),
  }));
  const pressed = {
    part: "talkKey",
    align: { x: "min" },
    facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "device",
    name: "walkie-talkie",
    draw: drawHandheldDevice<AutoMovieArchetypeRadio.Dimension>("radio", HANDHELD_DEVICE_UNITS, RADIO_MODELS, params, seed),
    parts: [
      extrudedPart("body", deviceOutline(build.corner, { "x-min": key }), shell, colors.case),
      extrudedPart(
        "facePlate",
        deviceOutline(build.corner),
        plate,
        colors.face,
        Array.from({ length: grille.slots }, (_, index) =>
          rectangleOutline<Dimension>(
            scaled(grille.width, width),
            scaled(grille.slot, height),
            {
              x: 0,
              y: scaled(
                grille.y - 0.5 + (index - (grille.slots - 1) / 2) * grille.pitch,
                height,
              ),
            },
          ),
        ),
      ),
      roundPart(
        "antenna",
        scaled(antenna.diameter / 2, width),
        scaled(antenna.length, height),
        colors.antenna,
      ),
      ...knobs.map((knob) =>
        roundPart<Dimension>(
          `${knob.id}Knob`,
          scaled(knob.diameter / 2, width),
          scaled(knob.height, height),
          colors.knob,
        ),
      ),
      ...key.parts,
      ...knobs.map(({ pointer }) => pointer.part),
    ],
    connections: [
      placeAt("body", { y: middle, z: shellZ }),
      placeAt("facePlate", { y: middle, z: difference(face, scaled(0.5, plate)) }),
      placeAt("antenna", { x: scaled(antenna.x, width), y: height }),
      ...knobs.map((knob) =>
        placeAt<Dimension>(`${knob.id}Knob`, { x: scaled(knob.x, width), y: height }),
      ),
      ...key.connections,
      ...knobs.map(({ pointer }) => pointer.connection),
    ],
    relations: [
      { type: "apart", things: ["channelKnob"], from: ["antenna", "volumeKnob"] },
      { type: "on", things: ["antenna", "channelKnob", "volumeKnob"], of: "body" },
    ],
    joints: [
      {
        id: "talk",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: pressed,
        travel: scaled(talk.travel, thickness),
        carries: ["talkKey"],
        rides: null,
      },
      ...knobs.map((knob) => ({
        id: knob.id,
        kind: "hinge" as const,
        label: "knob",
        at: { part: `${knob.id}Knob`, align: { y: "max" as const } },
        travel: knob.travel,
        carries: [`${knob.id}Knob`, `${knob.id}Pointer`],
        rides: null,
      })),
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
        id: "speaker",
        at: {
          part: null,
          offset: { y: middle, z: face },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: height,
      },
      {
        id: "talkPush",
        at: pressed,
        rides: "talk",
        width: scaled(talk.length, height),
        depth: scaled(talk.breadth, thickness),
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

type Dimension = AutoMovieArchetypeRadio.Dimension;
