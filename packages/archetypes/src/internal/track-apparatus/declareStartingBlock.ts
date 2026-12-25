import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { TRACK_COLORS } from "./TRACK_COLORS";

/**
 * A rail back from the origin, pinned to the track, and on it two clamps that
 * slide. Each holds a covered plate at its side, which leans back by its angle
 * with its face forward and up.
 *
 * @reference World Athletics Competition and Technical Rules, 2020 edition,
 * https://athletics.lv/file/download/61151, Technical Rule 15.2: two sloped foot
 * plates on a rigid frame, adjustable forward and backward and held by clamps,
 * with a cover for the shoes' spikes and pins in the track.
 */
export function declareStartingBlock(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeStartingBlock.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...TRACK_COLORS.startingBlock, ...params.colors };
  const rail = quantity<Dimension>("rail");
  const railHeight = quantity<Dimension>("railHeight");
  const railLength = quantity<Dimension>("railLength");
  const setback = quantity<Dimension>("setback");
  const spacing = quantity<Dimension>("spacing");
  const plateWidth = quantity<Dimension>("plateWidth");
  const plateHeight = quantity<Dimension>("plateHeight");
  const thickness = quantity<Dimension>("plateThickness");
  const cover = quantity<Dimension>("coverThickness");
  const clamp = quantity<Dimension>("clampLength");
  // The rear plate lies the spacing behind the front one.
  const behind = sum(setback, spacing);
  // Half of the free rail between the clamps belongs to each.
  const between = scaled(0.5, difference(spacing, clamp));
  // The runner faces `+Z`, so the right foot is the one toward `-X`.
  const [front, rear] =
    params.frontFoot === "left"
      ? (["max", "min"] as const)
      : (["min", "max"] as const);
  const plates = [
    {
      name: "front",
      side: front,
      inner: rear,
      z: scaled(-1, setback),
      // The plates lean back, against the sense of a turn about +X.
      lean: scaled(-1, quantity<Dimension>("angle")),
      forward: setback,
      back: between,
    },
    {
      name: "rear",
      side: rear,
      inner: front,
      z: scaled(-1, behind),
      lean: scaled(-1, quantity<Dimension>("rearAngle")),
      forward: between,
      back: difference(railLength, sum(behind, clamp)),
    },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "startingBlock",
    name: "starting block",
    draw,
    parts: [
      {
        id: "rail",
        color: colors.rail,
        shape: { type: "box", width: rail, height: railHeight, depth: railLength },
      },
      {
        id: "spike",
        color: colors.fitting,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("spikeDiameter")),
          from: { part: null },
          to: { part: null, offset: { y: scaled(-1, quantity<Dimension>("spikeLength")) } },
        },
      },
      ...plates.flatMap(({ name }): Node<IAutoMovieModelElement>[] => [
        {
          id: `${name}Clamp`,
          color: colors.fitting,
          shape: {
            type: "box",
            width: rail,
            height: quantity<Dimension>("clampHeight"),
            depth: clamp,
          },
        },
        {
          id: `${name}Plate`,
          color: colors.plate,
          shape: { type: "box", width: plateWidth, height: plateHeight, depth: thickness },
        },
        {
          id: `${name}Cover`,
          color: colors.cover,
          surface: "rubber",
          shape: { type: "box", width: plateWidth, height: plateHeight, depth: cover },
        },
      ]),
    ],
    repeats: [
      {
        parts: ["spike"],
        at: { part: null, offset: { z: scaled(-0.5, railLength) } },
        course: { type: "line", along: "z", align: "center", length: railLength, space: "around" },
        count: params.spikes ?? SPIKES,
        first: 1,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "rail", align: { y: "min", z: "max" } },
      },
      ...plates.flatMap(
        ({ name, side, inner, z, lean }): Node<IAutoMovieModelConnection>[] => [
          {
            parent: { part: "rail", align: { y: "max", z: "max" }, offset: { z } },
            child: { part: `${name}Clamp`, align: { y: "min", z: "max" } },
          },
          // The plate's back edge lies at the rail's top and its face's foot the
          // setting behind the rail's front end, against the clamp's side.
          {
            parent: {
              part: null,
              cast: {
                from: {
                  part: "rail",
                  align: { x: side, y: "max", z: "max" },
                  offset: { z },
                  turn: { x: lean },
                  reach: { z: scaled(-1, sum(thickness, cover)) },
                },
                toward: { x: 0, y: 1, z: 0 },
                stop: { plane: { part: null, offset: { y: railHeight } } },
              },
              turn: { x: lean },
            },
            child: {
              part: `${name}Plate`,
              align: { x: inner, y: "min", z: "min" },
            },
          },
          {
            parent: { part: `${name}Plate`, align: { z: "max" } },
            child: { part: `${name}Cover`, align: { z: "min" } },
          },
        ],
      ),
    ],
    joints: plates.map(
      ({ name, forward, back }): Node<IAutoMovieModelJoint<Affordance>> => ({
        id: `${name}Slide`,
        kind: "slider",
        at: {
          part: `${name}Clamp`,
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: forward,
        reverse: back,
        carries: [`${name}Clamp`, `${name}Plate`, `${name}Cover`],
        rides: null,
      }),
    ),
    relations: [
      { type: "on", things: ["frontClamp", "rearClamp"], of: "rail" },
      { type: "apart", things: ["frontClamp"], from: ["rearClamp"] },
    ],
    sites: touching(plates.map(
      ({ name }): Node<IAutoMovieModelSite<Affordance>> => ({
        id: name,
        at: {
          part: `${name}Cover`,
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: plateWidth,
        depth: plateHeight,
      }),
    )),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "metal" },
  };
}
type Dimension = AutoMovieArchetypeStartingBlock.Dimension;
type Affordance = AutoMovieArchetypeStartingBlock.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Pins under the rail where the author gives no count; estimated. */
const SPIKES: number = 5;
