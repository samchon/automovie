import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { BOWLING_LANE_PINS } from "./BOWLING_LANE_PINS";

/**
 * A ten-pin lane with the foul line at Z = 0, the approach along -Z and the
 * first pin 60 ft along +Z.
 */
export function declareBowlingLane(
  draw: IAutoMovieModelDraw<"width">,
  params: AutoMovieArchetypeBowlingLane.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBowlingLane.Affordance, "width"> {
  const width = { dimension: "width" } as const;
  const inch: number = AutoMovieArchetypeUnits.INCH;
  const spacing: number = 12 * inch;
  const head: number = 60 * spacing;
  const length: number = head + 34.1875 * inch;
  const approach: number = 15 * spacing;
  const gutter: number = 9.25 * inch;
  // Authored: the gutters' depth below the lane and the lane bed's height, metres.
  const sunk: number = -0.11;
  const height: number = 0.08;
  /** The lane with its two gutters. */
  const across = ({ operator: "+", left: width, right: 2 * gutter } as const);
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
  /** The top of a pin's footing, level with the lane. */
  const footing = (
    foot: { parent: string | null; turn: number },
    offset: { y?: number } = {},
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, "width"> =>
    foot.parent === null
      ? { part: null, offset: { ...offset, z: head } }
      : {
          part: foot.parent,
          align: { y: "max" },
          offset,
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
        color: "#b68b52",
        shape: {
          type: "box",
          width: across,
          height,
          depth: approach - inch,
        },
      },
      {
        id: "foulLine",
        color: "#24201e",
        shape: { type: "box", width: across, height, depth: inch },
      },
      {
        id: "lane",
        color: "#d8ad67",
        shape: { type: "box", width, height, depth: length },
      },
      ...gutters.map(
        ({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, "width"> => ({
          id: name,
          color: "#51555b",
          shape: { type: "box", width: gutter, height, depth: length },
        }),
      ),
      ...pins.map(
        ({ name, foot }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, "width"> => ({
          id: name,
          color: "#7a5d39",
          shape: {
            type: "strut",
            radius: 1.125 * inch,
            from: footing(foot, { y: -0.001 }),
            to: footing(foot),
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
        ({ name, side }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, "width"> => ({
          parent: {
            part: "lane",
            align: { x: side, y: "max", z: "min" },
            offset: { y: sunk },
          },
          child: {
            part: name,
            align: { x: side === "max" ? "min" : "max", y: "max", z: "min" },
          },
        }),
      ),
    ],
    sites: [
      ...gutters.map(
        ({
          name,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeBowlingLane.Affordance>, "width"> => ({
          id: name,
          kind: "surface",
          at: { part: name, align: { y: "max" } },
          width: gutter,
          depth: length,
        }),
      ),
      {
        id: "approach",
        kind: "surface",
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
        kind: "surface",
        at: { part: "lane", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "foulLine",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      ...pins.map(
        ({
          name,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeBowlingLane.Affordance>, "width"> => ({
          id: name,
          kind: "socket",
          at: { part: name, align: { y: "max" } },
        }),
      ),
    ],
    physics: { mass: params.mass, material: "wood" },
  };
}
