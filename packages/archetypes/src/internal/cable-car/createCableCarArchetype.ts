import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCableCar } from "../../models/vehicles/rail/AutoMovieArchetypeCableCar";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { geared } from "../rig-ties/geared";
import { CABLE_CAR_ENDS } from "./CABLE_CAR_ENDS";
import { CABLE_CAR_BUILD } from "./CABLE_CAR_BUILD";
import { CABLE_CAR_COLORS } from "./CABLE_CAR_COLORS";
import { CABLE_CAR_UNITS } from "./CABLE_CAR_UNITS";

type Dimension = AutoMovieArchetypeCableCar.Dimension;

const CORNERS = [
  ["post1", 1, 1],
  ["post2", 1, -1],
  ["post3", -1, 1],
  ["post4", -1, -1],
] as const;
const ENDS = [
  ["front", 1],
  ["rear", -1],
] as const;

/** A grip, a hanger and a glazed cabin with a pair of sliding leaves. */
export function createCableCarArchetype(
  params: AutoMovieArchetypeCableCar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCableCar.Affordance, Dimension> {
  const { location, id, build, colors: stated, ...fixed } = params;
  const colors = { ...CABLE_CAR_COLORS, ...stated };
  const { swing, grip, glazing: opacity, bench } = {
    ...CABLE_CAR_BUILD,
    ...build,
  };
  const hangerLength = { dimension: "hangerLength" } as const;
  const hangerDiameter = { dimension: "hangerDiameter" } as const;
  const gripWidth = scaled<Dimension>(grip.width, hangerDiameter);
  const gripHeight = scaled<Dimension>(grip.height, hangerDiameter);
  const gripDepth = scaled<Dimension>(grip.depth, hangerDiameter);
  const cabinLength = { dimension: "cabinLength" } as const;
  const cabinWidth = { dimension: "cabinWidth" } as const;
  const cabinHeight = { dimension: "cabinHeight" } as const;
  const wall = { dimension: "wall" } as const;
  const sill = { dimension: "sill" } as const;
  const doorWidth = { dimension: "doorWidth" } as const;
  const seatHeight = { dimension: "seatHeight" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const roof = scaled<Dimension>(-1, hangerLength);
  const bottom = difference<Dimension>(roof, cabinHeight);
  const floorY = sum<Dimension>(bottom, wall);
  const sillY = sum<Dimension>(floorY, sill);
  const thick = scaled<Dimension>(2, wall);
  const room = difference<Dimension>(cabinHeight, thick);
  const pane = difference<Dimension>(room, sill);
  const inside = difference<Dimension>(cabinLength, thick);
  const across = difference<Dimension>(cabinWidth, thick);
  const beside = scaled<Dimension>(0.5, difference(inside, doorWidth));
  const leaf = scaled<Dimension>(0.5, doorWidth);
  const halfLength = scaled<Dimension>(0.5, cabinLength);
  const halfWidth = scaled<Dimension>(0.5, cabinWidth);
  const wallZ = difference<Dimension>(halfLength, wall);
  const side = scaled<Dimension>(-1, halfWidth);
  const outward = (sign: 1 | -1) => (sign > 0 ? "max" : "min");
  const inward = (sign: 1 | -1) => (sign > 0 ? "min" : "max");
  const cabin: string[] = [
    "hangerBar",
    "roof",
    "deck",
    ...CORNERS.map(([post]) => post),
    ...["front", "rear", "blind", "besideFront", "besideRear"].flatMap(
      (panel) => [`${panel}Panel`, `${panel}Pane`],
    ),
    ...ENDS.map(([end]) => `${end}Bench`),
  ];
  return {
    type: "model",
    location,
    id: id ?? "cableCar",
    name: "cable car",
    draw: {
      family: "cableCar",
      units: CABLE_CAR_UNITS,
      seed,
      fixed,
      limits: authoredLimits(CABLE_CAR_UNITS, {
        hangerLength: "The cabin hangs under the cable.",
        hangerDiameter: "The hanger carries the cabin.",
        cabinLength: "Passengers stand in the cabin.",
        cabinWidth: "Passengers stand in the cabin.",
        cabinHeight: "Passengers stand in the cabin.",
        wall: "The cabin is a shell.",
        sill: "The windows begin above the floor.",
        doorWidth: "Passengers board through the doorway.",
        seatHeight: "Passengers sit on the benches.",
        seatDepth: "Passengers sit on the benches.",
        mass: "The carriage weighs something.",
      }),
      constraints: [
        {
          terms: { cabinLength: 1, wall: -2, doorWidth: -1 },
          minimum: 0,
          reason: "Walls stand beside the doorway.",
        },
        {
          terms: { cabinHeight: 1, wall: -2, sill: -1 },
          minimum: 0,
          reason: "The windows end below the roof.",
        },
        {
          terms: { cabinWidth: 1, wall: -2 },
          minimum: 0,
          reason: "The cabin is wider than its walls.",
        },
      ],
    },
    parts: [
      boxPart<Dimension>(
        "grip",
        gripWidth,
        gripHeight,
        gripDepth,
        colors.hanger,
      ),
      rodPart<Dimension>(
        "hangerBar",
        scaled(0.5, hangerDiameter),
        {},
        { y: roof },
        colors.hanger,
        false,
      ),
      boxPart<Dimension>("roof", cabinWidth, wall, cabinLength, colors.paint),
      boxPart<Dimension>("deck", cabinWidth, wall, cabinLength, colors.floor),
      ...CORNERS.map(([post]) =>
        boxPart<Dimension>(post, wall, room, wall, colors.frame),
      ),
      ...ENDS.flatMap(([end]) => [
        boxPart<Dimension>(`${end}Panel`, across, sill, wall, colors.paint),
        {
          ...boxPart<Dimension>(`${end}Pane`, across, pane, wall, colors.glass),
          opacity,
        },
      ]),
      boxPart<Dimension>("blindPanel", wall, sill, inside, colors.paint),
      {
        ...boxPart<Dimension>("blindPane", wall, pane, inside, colors.glass),
        opacity,
      },
      ...(["besideFront", "besideRear"] as const).flatMap((panel) => [
        boxPart<Dimension>(`${panel}Panel`, wall, sill, beside, colors.paint),
        {
          ...boxPart<Dimension>(`${panel}Pane`, wall, pane, beside, colors.glass),
          opacity,
        },
      ]),
      ...ENDS.map(([end]) => ({
        ...boxPart<Dimension>(`${end}Leaf`, wall, room, leaf, colors.glass),
        opacity,
      })),
      ...ENDS.map(([end]) => ({
        ...boxPart<Dimension>(
          `${end}Bench`,
          across,
          seatHeight,
          seatDepth,
          colors.benches,
        ),
        density: bench,
      })),
    ],
    connections: [
      placeAt<Dimension>("roof", { y: roof }, { y: "max" }),
      placeAt<Dimension>("deck", { y: bottom }, { y: "min" }),
      ...CORNERS.map(([post, x, z]) =>
        placeAt<Dimension>(
          post,
          { x: scaled(x, halfWidth), y: floorY, z: scaled(z, halfLength) },
          { x: outward(x), y: "min", z: outward(z) },
        ),
      ),
      ...ENDS.flatMap(([end, sign]) => [
        placeAt<Dimension>(
          `${end}Panel`,
          { y: floorY, z: scaled(sign, halfLength) },
          { y: "min", z: outward(sign) },
        ),
        placeAt<Dimension>(
          `${end}Pane`,
          { y: sillY, z: scaled(sign, halfLength) },
          { y: "min", z: outward(sign) },
        ),
      ]),
      placeAt<Dimension>(
        "blindPanel",
        { x: side, y: floorY },
        { x: "min", y: "min" },
      ),
      placeAt<Dimension>(
        "blindPane",
        { x: side, y: sillY },
        { x: "min", y: "min" },
      ),
      ...(
        [
          ["besideFront", 1],
          ["besideRear", -1],
        ] as const
      ).flatMap(([panel, sign]) => [
        placeAt<Dimension>(
          `${panel}Panel`,
          { x: halfWidth, y: floorY, z: scaled(sign, wallZ) },
          { x: "max", y: "min", z: outward(sign) },
        ),
        placeAt<Dimension>(
          `${panel}Pane`,
          { x: halfWidth, y: sillY, z: scaled(sign, wallZ) },
          { x: "max", y: "min", z: outward(sign) },
        ),
      ]),
      ...ENDS.map(([end, sign]) =>
        placeAt<Dimension>(
          `${end}Leaf`,
          { x: halfWidth, y: floorY },
          { x: "min", y: "min", z: inward(sign) },
        ),
      ),
      ...ENDS.map(([end, sign]) =>
        placeAt<Dimension>(
          `${end}Bench`,
          { y: floorY, z: scaled(sign, wallZ) },
          { y: "min", z: outward(sign) },
        ),
      ),
    ],
    // The hanger bar starts at the grip block's centre.
    fits: [
      {
        parts: ["grip", "hangerBar"],
        depth: larger(
          scaled(0.5, hangerDiameter),
          smaller(
            scaled(0.5, gripWidth),
            smaller(
              scaled(0.5, gripHeight),
              scaled(0.5, gripDepth),
            ),
          ),
        ),
      },
    ],
    joints: [
      {
        id: "hanger",
        kind: "hinge",
        at: {
          part: null,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: swing,
        reverse: swing,
        carries: cabin,
      },
      {
        id: "frontDoor",
        kind: "slider",
        at: {
          part: "frontLeaf",
          align: { x: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: leaf,
        carries: ["frontLeaf"],
        rides: "hanger",
      },
      {
        id: "rearDoor",
        kind: "slider",
        at: {
          part: "rearLeaf",
          align: { x: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        carries: ["rearLeaf"],
        rides: "hanger",
      },
    ],
    rig: {
      couplings: [geared<Dimension>("rearDoor", "frontDoor")],
      symmetries: sidesAlike(CABLE_CAR_ENDS, "z", [{ of: "hanger" }]),
    },
    relations: [
      { type: "apart", things: ["frontBench"], from: ["rearBench"] },
      {
        type: "apart",
        things: ["frontLeaf", "rearLeaf"],
        from: ["roof", "deck", "besideFrontPanel", "besideFrontPane", "besideRearPanel", "besideRearPane"],
      },
      { type: "apart", things: ["roof"], from: ["grip"] },
      {
        type: "clear",
        things: ["frontLeaf"],
        of: "roof",
        normal: { x: 0, y: 0, z: -1 },
        offset: scaled(-1, halfLength),
      },
      {
        type: "clear",
        things: ["rearLeaf"],
        of: "roof",
        normal: { x: 0, y: 0, z: 1 },
        offset: scaled(-1, halfLength),
      },
    ],
    sites: touching([
      {
        id: "inside",
        at: { part: "deck", align: { y: "max" } },
        width: across,
        depth: difference<Dimension>(inside, scaled(2, seatDepth)),
      },
      ...ENDS.map(
        ([end, sign]) =>
          sitting({
            id: `${end}Seat`,
            at: {
              part: `${end}Bench`,
              align: { y: "max", z: inward(sign) },
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: -sign, y: 0, z: 0 },
              },
            },
            width: across,
            depth: seatDepth,
          }),
      ),
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
