import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BOWLING_LANE_PINS } from "./BOWLING_LANE_PINS";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A lane with the foul line at Z = 0, the approach along -Z and the first pin
 * along +Z.
 */
export function declareBowlingLane(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeBowlingLane.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBowlingLane.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.bowlingLane, ...params.colors };
  const width = quantity<Dimension>("width");
  const spacing = quantity<Dimension>("spacing");
  const head = quantity<Dimension>("headpin");
  const length = sum(head, quantity<Dimension>("pit"));
  const approach = quantity<Dimension>("approach");
  const line = quantity<Dimension>("foulLine");
  const gutter = quantity<Dimension>("gutter");
  const height = quantity<Dimension>("slab");
  /** The lane with its two gutters. */
  const across = sum(width, scaled(2, gutter));
  const gutters = [
    { name: "leftGutter", side: "max" },
    { name: "rightGutter", side: "min" },
  ] as const;
  // A triangle of pins 12 in apart: each pin lies one spacing from a pin of the
  // row before it, 30 degrees to one side of the lane's axis.
  const pins = [
    { parent: null, turn: 0 },
    { parent: 0, turn: 30 },
    { parent: 0, turn: -30 },
    { parent: 1, turn: 30 },
    { parent: 1, turn: -30 },
    { parent: 2, turn: -30 },
    { parent: 3, turn: 30 },
    { parent: 3, turn: -30 },
    { parent: 4, turn: -30 },
    { parent: 5, turn: -30 },
  ].map(({ parent, turn }, index) => ({
    name: BOWLING_LANE_PINS[index]!,
    foot: {
      parent: parent === null ? null : BOWLING_LANE_PINS[parent]!,
      turn,
    },
  }));
  /** The middle of a pin's spot on the lane, or a height above it. */
  const footing = (
    foot: { parent: string | null; turn: number },
    above: IAutoMovieModelDeclaration.IBind<number, Dimension> = 0,
  ): Node<IAutoMovieModelAnchor> =>
    foot.parent === null
      ? { part: null, offset: { y: above, z: head } }
      : {
          part: foot.parent,
          align: { y: "min" },
          offset: { y: above },
          turn: { y: foot.turn },
          reach: { z: spacing },
        };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bowlingLane",
    name: "ten-pin bowling lane",
    draw,
    parts: [
      {
        id: "approach",
        color: colors.approach,
        shape: {
          type: "box",
          width: across,
          height,
          depth: difference(approach, line),
        },
      },
      {
        id: "foulLine",
        color: colors.foulLine,
        shape: { type: "box", width: across, height, depth: line },
      },
      {
        id: "lane",
        color: colors.lane,
        shape: { type: "box", width, height, depth: length },
      },
      ...gutters.map(
        ({ name }): Node<IAutoMovieModelElement> => ({
          id: name,
          color: colors.gutters,
          shape: { type: "box", width: gutter, height, depth: length },
        }),
      ),
      ...pins.map(
        ({ name, foot }): Node<IAutoMovieModelElement> => ({
          id: name,
          color: colors.pins,
          shape: {
            type: "strut",
            radius: quantity<Dimension>("spot"),
            from: footing(foot),
            to: footing(foot, quantity<Dimension>("inlay")),
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "foulLine", align: { y: "max", z: "max" } },
      },
      {
        parent: { part: "foulLine", align: { z: "min" } },
        child: { part: "approach", align: { z: "max" } },
      },
      {
        parent: { part: null },
        child: { part: "lane", align: { y: "max", z: "min" } },
      },
      ...gutters.map(
        ({ name, side }): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: "lane",
            align: { x: side, y: "max", z: "min" },
            offset: { y: scaled(-1, quantity<Dimension>("gutterDrop")) },
          },
          child: {
            part: name,
            align: { x: side === "max" ? "min" : "max", y: "max", z: "min" },
          },
        }),
      ),
    ],
    relations: [
      // The lane's side closes each gutter down to its floor.
      { type: "on", things: gutters.map(({ name }) => ({ part: name, end: "y-max" as const })), of: "lane" },
      { type: "on", things: BOWLING_LANE_PINS, of: "lane" },
      { type: "apart", things: BOWLING_LANE_PINS, from: BOWLING_LANE_PINS },
    ],
    sites: touching([
      ...gutters.map(
        ({
          name,
        }): Node<IAutoMovieModelSite<AutoMovieArchetypeBowlingLane.Affordance>> => ({
          id: name,
          at: { part: name, align: { y: "max" } },
          width: gutter,
          depth: length,
        }),
      ),
      {
        id: "approach",
        // Midway over the approach and the foul line together.
        at: {
          part: "approach",
          align: { y: "max", z: "min" },
          spread: {
            index: 0,
            count: 1,
            to: { part: "foulLine", align: { y: "max", z: "max" } },
            space: "around",
          },
        },
        width: across,
        depth: approach,
      },
      {
        id: "lane",
        at: { part: "lane", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "foulLine",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      ...pins.map(
        ({
          name,
        }): Node<IAutoMovieModelSite<AutoMovieArchetypeBowlingLane.Affordance>> => ({
          id: name,
          at: { part: name, align: { y: "max" } },
        }),
      ),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
type Dimension = AutoMovieArchetypeBowlingLane.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
