import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { extrudedPart } from "../device-parts/extrudedPart";
import { paintedMark } from "../device-parts/paintedMark";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { roundPart } from "../device-parts/roundPart";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";
import { RADIO_BUILD } from "./RADIO_BUILD";
import { RADIO_COLORS } from "./RADIO_COLORS";
import { RADIO_MODELS } from "./RADIO_MODELS";
import { declareDeviceEdgeButton } from "./declareDeviceEdgeButton";
import { deviceOutline } from "./deviceOutline";
import { drawHandheldDevice } from "./drawHandheldDevice";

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
  const sizing = drawHandheldDevice<Dimension>(
    "radio", HANDHELD_DEVICE_UNITS, RADIO_MODELS, params, seed,
  );
  const draw = {
    ...sizing,
    units: { ...sizing.units, slots: "" as const },
    fixed: { ...sizing.fixed, slots: grille.slots },
    limits: {
      ...sizing.limits,
      slots: countLimit<Dimension>(0, "The grille shows whole slots.", MOST_COPIES),
    },
  };
  const colors = { ...RADIO_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const face = scaled(0.5, thickness);
  const middle = scaled(0.5, height);
  const plate = scaled(build.face, thickness);
  const shell = scaled(difference<never>(1, build.face), thickness);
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
        scaled(scaled<never>(pointer.width, build[id].diameter), width),
        scaled(scaled<never>(pointer.length, build[id].diameter), width),
        { x: 0, y: scaled(scaled<never>(pointer.y, build[id].diameter), width) },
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
    draw,
    groups: [{
      count: { name: "slots", value: grille.slots, least: 0, most: MOST_COPIES, reason: "The grille shows whole slots." },
      index: "slot",
      each: {
        holes: {
          facePlate: [rectangleOutline<Scope>(scaled(grille.width, width), scaled(grille.slot, height), {
            x: 0,
            y: scaled<Scope>(
              sum<Scope>(difference<never>(grille.y, 0.5), scaled<Scope>(
                difference<Scope>({ dimension: "{slot}" }, scaled<never>(0.5, difference<never>(grille.slots, 1))),
                grille.pitch,
              )),
              height,
            ),
          })],
        },
      },
    }],
    parts: [
      extrudedPart("body", deviceOutline(build.corner, { "x-min": key }), shell, colors.case),
      extrudedPart(
        "facePlate",
        deviceOutline(build.corner),
        plate,
        colors.face,
      ),
      roundPart(
        "antenna",
        scaled(scaled<never>(0.5, antenna.diameter), width),
        scaled(antenna.length, height),
        colors.antenna,
      ),
      ...knobs.map((knob) =>
        roundPart<Dimension>(
          `${knob.id}Knob`,
          scaled(scaled<never>(0.5, knob.diameter), width),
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
type Scope = Dimension | IAutoMovieCountedGroup.Index;
