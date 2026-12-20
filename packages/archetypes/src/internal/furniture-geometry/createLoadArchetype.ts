import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { LOAD_BANDS } from "./LOAD_BANDS";
import { LOAD_UNITS } from "./LOAD_UNITS";

/** A floor-standing crate or sack with its length along X. */
export function createLoadArchetype(
  params: AutoMovieArchetypeLoad.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLoad.Affordance,
  AutoMovieArchetypeLoad.Dimension
> {
  const { kind, location, id, load = 0, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const crate = kind === "crate";
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum",
    unit: "m", source: "Measured load size.",
  } as const;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeLoad.Dimension> = {
    family: "load",
    units: LOAD_UNITS,
    seed,
    fixed: { ...fixed, load },
    limits: {
      length: span,
      height: { ...span, minimum: crate ? 0.03 : 0 },
      depth: crate ? { required: true, minimum: 0.12, maximum: null, unit: "m", source: "End grip length." } : span,
      mass: { ...span, maximum: 25, unit: "kg", source: "Production load limit." },
    },
    constraints: [{
      terms: { mass: 1, load: 1 }, maximum: 25, reason: "Production gross mass limit.",
    }],
    choices: { kind: { value: kind, options: {
      crate: { bands: LOAD_BANDS.crate }, sack: { bands: LOAD_BANDS.sack },
    } } },
  };
  const gross = { operator: "+", left: { dimension: "mass" }, right: { dimension: "load" } } as const;
  return {
    type: "model", location, id: id ?? "load",
    name: kind,
    draw,
    parts: [
      {
        id: kind,
        shape: { type: "box", width: length, height, depth },
        color: crate ? "#8a8f96" : "#c9bfa5",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
    ],
    sites: [
      ...(
        [
          ["left", "max", 1],
          ["right", "min", -1],
        ] as const
      ).map(
        ([
          side,
          end,
          out,
        ]): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeLoad.Affordance>, AutoMovieArchetypeLoad.Dimension> => ({
          id: side,
          kind: "handle",
          symmetry: "none",
          // A crate's grip hole lies under its top lip. A sack is held at half its thickness.
          at: {
            part: kind,
            align: { x: end, y: crate ? "max" : "center" },
            offset: { y: crate ? -0.03 : 0 },
            facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "two-hand",
          length: crate ? 0.12 : depth,
        }),
      ),
      {
        id: "top",
        kind: "stack-top",
        at: { part: kind, align: { y: "max" } },
      },
    ],
    physics: {
      mass: gross,
      material: "composite",
      acoustic: crate ? "wood" : "soft",
    },
  };
}
