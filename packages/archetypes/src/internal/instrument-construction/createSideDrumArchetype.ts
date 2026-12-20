import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import type { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";

/**
 * A side drum standing on its bottom head: its shell, the batter head on top
 * and the sling's hook on the shell's side at its top edge.
 */
export function createSideDrumArchetype(
  params: AutoMovieArchetypeSideDrum.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSideDrum.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  const diameter = { dimension: "diameter" } as const;
  const radius = { operator: "/", left: diameter, right: 2 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "side drum",
    draw: {
      family: "instrument",
      units: INSTRUMENT_BUILD_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "sideDrum", options: INSTRUMENT_OPTIONS } },
    },
    parts: [
      {
        id: "shell",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: { dimension: "depth" } } },
        },
        color: "#a3262d",
      },
    ],
    sites: [
      {
        id: "head",
        kind: "surface",
        at: { part: "shell", align: { y: "max" } },
        width: diameter,
        depth: diameter,
      },
      {
        id: "sling",
        kind: "hook",
        at: { part: "shell", align: { x: "max", y: "max" } },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "wood" },
  };
}
