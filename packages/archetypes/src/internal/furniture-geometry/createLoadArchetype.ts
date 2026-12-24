import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { roundedOutline } from "../device-parts/roundedOutline";
import { LOAD_CRATE_BUILD } from "./LOAD_CRATE_BUILD";
import { LOAD_UNITS } from "./LOAD_UNITS";
import { declareCrate } from "./declareCrate";

/** Radius of a filled sack's long edges where the author states none, metres: authored. */
const SACK_EDGE = 0.04;

/**
 * A floor-standing open crate or filled sack with its length along X.
 *
 * @todo A sack takes its shape from its filling. The compiler has no cloth shell
 *   that settles round a loose filling and sags between two hands; one replaces
 *   the rounded block.
 */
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
  const build = { ...LOAD_CRATE_BUILD, ...(params.kind === "crate" ? params.build : {}) };
  const { wall, hole } = build;
  const edge = params.kind === "sack" ? params.edge ?? SACK_EDGE : 0;
  const held = crate && params.load !== 0;
  const box = declareCrate(build, held);
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum",
    unit: "m", source: "Measured load size.",
  } as const;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeLoad.Dimension> = {
    family: "load",
    units: LOAD_UNITS,
    seed,
    fixed: {
      length: params.length, height: params.height, depth: params.depth,
      mass: params.mass, load: params.load,
    },
    limits: {
      length: { ...span, minimum: crate ? 2 * wall : 2 * edge, source: crate ? "The ends stand apart." : "Both rounded edges fit." },
      mass: { ...span, unit: "kg", source: "Weighed crate, or sack with its contents." },
    },
    choices: {
      kind: {
        value: kind,
        options: {
          crate: {
            limits: {
              height: { ...span, minimum: wall + hole.drop + hole.height, source: "The grip holes lie under the top lip and over the floor." },
              depth: { ...span, minimum: hole.width + 2 * wall, source: "The ends are wider than their grip holes." },
              load: {
                required: true, minimum: 0, maximum: null,
                unit: "kg", source: "Weighed contents of the crate.",
              },
            },
          },
          sack: {
            limits: {
              height: { ...span, minimum: 2 * edge, source: "Both rounded edges fit." },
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
    parts: crate
      ? box.parts
      : [
          {
            id: "sack",
            shape: { type: "extrusion", outer: roundedOutline(length, height, edge), depth },
            color: "#c9bfa5",
            surface: "fabric",
            ...(params.kind === "sack" && params.squeeze !== undefined
              ? { yields: params.squeeze }
              : {}),
          },
        ],
    connections: crate
      ? box.connections
      : [{ parent: { part: null }, child: { part: "sack", align: { y: "min" } } }],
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
            ...(crate
              ? { part: `end-${side}`, align: { y: "max", z: "max" }, axes: "model", offset: { y: -hole.drop } }
              : { part: kind, align: { x: end } }),
            facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "two-hand",
          length: crate ? hole.width : depth,
        }),
      ),
      {
        id: "top",
        kind: "stack-top",
        // A crate stands on the lip of the one below.
        at: { part: null, offset: { y: height } },
        extent: ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(([x, z]) => ({
          x: { operator: "*", left: x, right: length } as const, y: 0,
          z: { operator: "*", left: z, right: depth } as const,
        })),
      },
    ],
    physics: {
      mass: gross,
      material: "composite",
      acoustic: crate ? "wood" : "soft",
    },
  };
}
