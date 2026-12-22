import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { LOAD_LIMIT } from "./LOAD_LIMIT";
import { LOAD_UNITS } from "./LOAD_UNITS";

/** A crate's grip hole: its width and its depth under the top lip, metres. */
const HOLE = { width: 0.12, drop: 0.03 } as const;

/** A floor-standing crate or sack with its length along X. */
export function createLoadArchetype(
  params: AutoMovieArchetypeLoad.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLoad.Affordance,
  AutoMovieArchetypeLoad.Dimension
> {
  const { kind, location, id } = params;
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
    fixed: params,
    limits: {
      length: span,
      mass: { ...span, maximum: LOAD_LIMIT, unit: "kg", source: "Production load limit." },
    },
    choices: {
      kind: {
        value: kind,
        options: {
          crate: {
            limits: {
              height: { ...span, minimum: HOLE.drop, source: "The grip holes lie under the top lip." },
              depth: { required: true, minimum: HOLE.width, maximum: null, unit: "m", source: "End grip length." },
              load: {
                required: true, minimum: 0, maximum: crate ? LOAD_LIMIT - params.mass : null,
                unit: "kg", source: "Crate payload limit for this production.",
              },
            },
          },
          sack: {
            limits: {
              height: span,
              depth: span,
              load: { minimum: 0, maximum: 0, unit: "kg", source: "A sack already includes its contents." },
            },
          },
        },
      },
    },
  };
  const mass = { dimension: "mass" } as const;
  const gross = crate
    ? ({ operator: "+", left: mass, right: { dimension: "load" } } as const)
    : mass;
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
            offset: { y: crate ? -HOLE.drop : 0 },
            facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "two-hand",
          length: crate ? HOLE.width : depth,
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
