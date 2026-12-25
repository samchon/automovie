import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLadle } from "../../models/props/household/AutoMovieArchetypeLadle";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { LADLE_COLORS } from "./LADLE_COLORS";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { declareCutleryBowl } from "./declareCutleryBowl";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/**
 * A steel hook ladle, its hook turning back from Y zero and its hollow bowl at
 * the far end.
 */
export function createLadleArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeLadle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLadle.Affordance,
  HandToolDrawDimension
> {
  const colors = { ...LADLE_COLORS, ...chosen };
  const wire = scaled<HandToolDrawDimension>(0.5, quantity("gripDiameter"));
  const hook = quantity<HandToolDrawDimension>("hook");
  const start = sum<HandToolDrawDimension>(hook, wire);
  const handle = declareToolHandle(
    difference(quantity("length"), quantity("bowl")),
    colors.handle,
    { steel: true, start },
  );
  const bowl = declareCutleryBowl(colors.bowl);
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "ladle",
    draw: drawHandTool("ladle", params, seed),
    parts: [
      handle.part,
      bowl.part,
      {
        // Half a turn from the handle's end round to behind it.
        id: "hook",
        shape: {
          type: "torus",
          radius: hook,
          tube: wire,
          arc: { from: 90, to: 270 },
          segments: 12,
          round: true,
        },
        color: colors.handle,
        surface: "steel",
      },
    ],
    // The hook's rounded end lies in the handle's.
    fits: [{ parts: ["handle", "hook"], depth: wire }],
    connections: [
      bowl.connection,
      {
        parent: {
          part: null,
          offset: { y: start, z: scaled(-1, hook) },
          turn: { z: 90 },
        },
        child: { part: "hook" },
      },
    ],
    sites: touching([handle.site, bowl.site]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
