import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeTableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { TABLE_KNIFE_COLORS } from "./TABLE_KNIFE_COLORS";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/**
 * A table knife, its butt on the origin and its blade toward `+Y`, the back
 * toward `-Z` and the edge toward `+Z`.
 *
 * The blade thins from its back to its edge, which curves round to the back over
 * the last of the blade by as much as the blade is wide.
 */
export function createTableKnifeArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeTableKnife.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTableKnife.Affordance,
  HandToolDrawDimension
> {
  const colors = { ...TABLE_KNIFE_COLORS, ...chosen };
  const blade = quantity<HandToolDrawDimension>("blade");
  const width = quantity<HandToolDrawDimension>("bladeWidth");
  const thickness = quantity<HandToolDrawDimension>("bladeThickness");
  const handle = declareToolHandle(
    difference(quantity("length"), blade),
    colors.handle,
  );
  const back: Bind = scaled(-0.5, width);
  /** The wedge across the blade at one height, its edge at `z`. */
  const section = (
    y: Bind,
    z: Bind,
  ): readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelPoint,
    HandToolDrawDimension
  >[] => [
    { x: scaled(-0.5, thickness), y, z: back },
    { x: scaled(0.5, thickness), y, z: back },
    { x: 0, y, z },
  ];
  const shoulder = difference<HandToolDrawDimension>(blade, width);
  const tip = Array.from({ length: ROUNDING }, (_, step) => {
    const turn: number = (90 * (step + 1)) / ROUNDING;
    return section(
      sum(shoulder, {
        operator: "*",
        left: { function: "sin", of: turn },
        right: width,
      }),
      sum(sum(back, thickness), {
        operator: "*",
        left: { function: "cos", of: turn },
        right: difference(width, thickness),
      }),
    );
  });
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "knife",
    draw: drawHandTool("knife", params, seed),
    parts: [
      handle.part,
      {
        id: "blade",
        shape: {
          type: "loft",
          outer: [
            section(0, scaled(0.5, width)),
            section(shoulder, scaled(0.5, width)),
            ...tip,
          ],
        },
        color: colors.blade,
        // Polished steel.
        roughness: 0.2,
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "blade", align: { y: "min" } },
      },
    ],
    sites: touching([
      handle.site,
      {
        id: "face",
        at: {
          part: "blade",
          align: { y: "center", z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        length: blade,
      },
      {
        id: "tip",
        at: {
          part: "blade",
          align: { y: "max", z: "max" },
          offset: { y: scaled(-1, width) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Bind = IAutoMovieModelDeclaration.IBind<number, HandToolDrawDimension>;

/** Straight steps along the rounded tip. */
const ROUNDING: number = 5;
