import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeWashbasin } from "../../models/architecture/interior/AutoMovieArchetypeWashbasin";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { streamOf } from "../vessel-contents/streamOf";
import { SANITARY_COLORS } from "./SANITARY_COLORS";
import { drawSanitary } from "./drawSanitary";

/** A wall-backed washbasin with a rim, tap lever and spout contact. */
export function createWashbasinArchetype(
  params: AutoMovieArchetypeWashbasin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWashbasin.Affordance,
  Dimension
> {
  const { stream, ...measures } = params;
  const colors = { ...SANITARY_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const basinDepth = quantity<Dimension>("basinDepth");
  const bowlWidth = quantity<Dimension>("bowlWidth");
  const bowlDepth = quantity<Dimension>("bowlDepth");
  const tapHeight = quantity<Dimension>("tapHeight");
  const tapOutlet = quantity<Dimension>("tapOutlet");
  const mixerRadius = scaled(0.5, quantity<Dimension>("tapDiameter"));
  const spoutRadius = scaled(0.5, quantity<Dimension>("spoutDiameter"));
  const turn = quantity<Dimension>("leverTurn");
  // The middle of the deck that the centred bowl leaves behind itself.
  const deck = scaled(0.25, difference(depth, bowlDepth));
  const mouth = sum(deck, quantity<Dimension>("tapReach"));
  const spoutAxis = sum(tapOutlet, spoutRadius);
  const back = difference(deck, mixerRadius);
  const mixer = (
    y: Value,
    z: Value,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
    part: "basin",
    align: { y: "max", z: "min" },
    offset: { y, z },
  });
  const water =
    stream === undefined
      ? null
      : streamOf<Dimension>({
          ...stream,
          id: "water",
          at: { ...mixer(tapOutlet, mouth), turn: { x: 180 } },
        });
  const section = (w: Value, d: Value) =>
    [0, basinDepth].map((y) =>
      CORNERS.map(({ x, z }) => ({ x: scaled(x, w), y, z: scaled(z, d) })),
    );
  return {
    type: "model",
    id: params.id ?? "washbasin",
    location: params.location,
    name: "washbasin",
    draw: drawSanitary(
      "washbasin",
      { leverTurn: TURN, leverLift: LIFT, ...measures },
      seed,
    ),
    relations: [
      { type: "above", things: ["floor"] },
      { type: "apart", things: ["tap-spout"], from: ["tap-lever"] },
    ],
    parts: [
      {
        // The wall carries it. Only its own bottom closes the bowl.
        id: "basin",
        shape: {
          type: "loft",
          closed: true,
          outer: section(width, depth),
          inner: section(bowlWidth, bowlDepth),
        },
        color: colors.body,
      },
      {
        id: "floor",
        shape: {
          type: "box",
          width,
          height: quantity<Dimension>("floorThickness"),
          depth,
        },
        color: colors.body,
      },
      {
        id: "tap-body",
        shape: {
          type: "strut",
          radius: mixerRadius,
          from: mixer(0, deck),
          to: mixer(tapHeight, deck),
        },
        color: colors.fittings,
      },
      {
        id: "tap-spout",
        shape: {
          type: "strut",
          radius: spoutRadius,
          // Out of the round body's axis, so the two join all round the spout.
          from: mixer(spoutAxis, deck),
          to: mixer(spoutAxis, mouth),
        },
        color: colors.fittings,
      },
      {
        id: "tap-lever",
        shape: {
          type: "box",
          width: quantity<Dimension>("leverWidth"),
          height: quantity<Dimension>("leverHeight"),
          depth: quantity<Dimension>("leverDepth"),
        },
        color: colors.lever,
      },
      ...(water?.parts ?? []),
    ],
    connections: [
      {
        parent: { part: "basin", align: { y: "min" } },
        child: { part: "floor", align: { y: "max" } },
      },
      {
        parent: { part: null, offset: { y: quantity<Dimension>("rim") } },
        child: { part: "basin", align: { y: "max", z: "min" } },
      },
      {
        // Forward from the mixer's back edge, where it lifts.
        parent: mixer(tapHeight, back),
        child: { part: "tap-lever", align: { y: "min", z: "min" } },
      },
      ...(water?.connections ?? []),
    ],
    ...(water && { outputs: water.outputs, rig: { channels: water.channels } }),
    joints: [
      {
        id: "tap",
        kind: "hinge",
        label: "knob",
        at: mixer(tapHeight, deck),
        carries: [],
        travel: turn,
        reverse: turn,
      },
      {
        id: "lift",
        kind: "hinge",
        at: {
          ...mixer(tapHeight, back),
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["tap-lever"],
        rides: "tap",
        travel: quantity<Dimension>("leverLift"),
      },
    ],
    sites: touching([
      {
        id: "edge",
        at: { part: "basin", align: { y: "max", z: "max" } },
        length: width,
      },
      {
        id: "bowl",
        at: { part: "basin", align: { y: "max" } },
        width: bowlWidth,
        depth: bowlDepth,
      },
      {
        id: "mouth",
        at: {
          ...mixer(tapOutlet, mouth),
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "stone",
    },
  };
}
type Dimension = AutoMovieArchetypeSanitary.Dimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * The mixer lever's turn to either side of the middle, degrees.
 *
 * @reference GROHE Eurosmart basin mixer 23993003, technical guide, p. 1,
 *   https://digitalassets.reecegroup.com.au/m/17e34382c958ae5c/original/Technical-Guide-GROHE-Eurosmart-New-Basin-Mixer-Chrome-Plated-5-Star.pdf:
 *   the 50 degrees drawn on each side in plan.
 */
const TURN: number = 50;

/** The mixer lever's authored lift from closed to full flow, degrees. */
const LIFT: number = 39;

/** The corners of a rectangle round the origin, as shares of its sides. */
const CORNERS = [
  { x: -0.5, z: -0.5 },
  { x: 0.5, z: -0.5 },
  { x: 0.5, z: 0.5 },
  { x: -0.5, z: 0.5 },
] as const;
