import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { combOutline } from "../device-parts/combOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";


/**
 * A steel fork with its butt at Y zero and its tines toward `+Y`.
 *
 * Tines and gaps share the plate's width in equal strips.
 */
export function createForkArchetype(
  params: AutoMovieArchetypeFork.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFork.Affordance,
  HandToolDrawDimension
> {
  const blade = quantity<HandToolDrawDimension>("blade");
  const plate = combOutline<HandToolDrawDimension>(
    params.tines ?? 4,
    1,
    quantity("bladeWidth"),
    difference(blade, quantity("tineLength")),
    blade,
  );
  const handle = declareToolHandle(difference(quantity("length"), blade), {
    steel: true,
    precision: true,
  });
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "fork",
    draw: drawHandTool("fork", params, seed),
    parts: [
      handle.part,
      {
        ...extrudedPart("tines", plate, quantity("sheet"), "#b9bcc0"),
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "tines", align: { y: "min" } },
      },
    ],
    sites: touching([
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: { part: "tines", align: { y: "max" } },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
