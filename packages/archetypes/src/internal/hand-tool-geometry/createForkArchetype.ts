import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { combOutline } from "../device-parts/combOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { FORK_COLORS } from "./FORK_COLORS";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/**
 * A steel fork with its butt at Y zero and its tines toward `+Y`.
 *
 * Tines and gaps share the plate's width, in equal strips unless its author
 * states the gap.
 */
export function createForkArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeFork.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFork.Affordance,
  HandToolDrawDimension
> {
  const colors = { ...FORK_COLORS, ...chosen };
  const blade = quantity<HandToolDrawDimension>("blade");
  const plate = combOutline<HandToolDrawDimension>(
    params.tines ?? 4,
    params.tineGap ?? 1,
    quantity("bladeWidth"),
    difference(blade, quantity("tineLength")),
    blade,
  );
  const handle = declareToolHandle(
    difference(quantity("length"), blade),
    colors.handle,
    {
      steel: true,
    },
  );
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "fork",
    draw: drawHandTool("fork", params, seed),
    parts: [handle.part],
    sites: touching([handle.site]),
    groups: [{
      ...plate.group,
      atFirst: {
        parts: [{
          ...extrudedPart("tines", plate.outer, quantity("sheet"), colors.tines),
          surface: "steel",
        }],
        connections: [{
          parent: { part: "handle", align: { y: "max" } },
          child: { part: "tines", align: { y: "min" } },
        }],
        sites: touching([{
          id: "face",
          at: { part: "tines", align: { y: "max" } },
        }]),
      },
    }],
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
