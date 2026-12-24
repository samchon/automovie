import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBarrel } from "../../models/furniture/AutoMovieArchetypeBarrel";
import { difference } from "../authored-measures/difference";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { BARREL_BANDS } from "./BARREL_BANDS";
import { BARREL_DRUMS } from "./BARREL_DRUMS";
import { BARREL_LOOKS } from "./BARREL_LOOKS";
import { BARREL_UNITS } from "./BARREL_UNITS";
import { BARREL_WALLS } from "./BARREL_WALLS";

/**
 * An upright closed barrel with its axis along model `+Y`: a thin wall with two
 * heads, and what it holds, which is weighed and not drawn.
 *
 * The contents weigh as one still block, which does not shift when the barrel tilts.
 */
export function createBarrelArchetype(
  params: AutoMovieArchetypeBarrel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarrel.Affordance,
  AutoMovieArchetypeBarrel.Dimension
> {
  const { kind, model, location, id, sizes, wall: stated, color, contents, ...fixed } = params;
  const wall = stated ?? BARREL_WALLS[kind];
  const looks = BARREL_LOOKS[kind];
  const mass = { dimension: "mass" } as const;
  const height = { dimension: "height" } as const;
  const radius = {
    operator: "*",
    left: 0.5,
    right: { dimension: "diameter" },
  } as const;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeBarrel.Dimension> = {
    family: "barrel",
    units: BARREL_UNITS,
    seed,
    fixed: { ...fixed, load: contents?.mass },
    limits: {
      load: {
        unit: "kg",
        minimum: 0,
        maximum: null,
        source: "Weighed contents.",
      },
    },
    choices: {
      kind: {
        value: kind,
        options: {
          steelDrum: {
            choices: {
              sizes: specimenChoice(
                sizes,
                BARREL_BANDS.steelDrum,
                BARREL_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: model,
                      options: {
                        DWG20459: { figures: BARREL_DRUMS.steelDrum!.DWG20459 },
                        DWG20443: { figures: BARREL_DRUMS.steelDrum!.DWG20443 },
                      },
                    },
                  },
                  fixes: ["height", "mass"],
                },
              ),
            },
          },
          keg: {
            choices: {
              sizes: specimenChoice(sizes, BARREL_BANDS.keg, BARREL_UNITS),
            },
            limits: {
              mass: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "kg",
                source: "Measured empty keg.",
              },
            },
          },
        },
      },
    },
  };
  return {
    type: "model", location, id: id ?? "barrel",
    name: looks.name,
    draw,
    parts: [
      {
        id: kind,
        shape: { type: "cylinder", radius, height },
        color: color ?? looks.color,
        surface: "steel",
        hollow: wall,
      },
      ...(contents === undefined
        ? []
        : [
            {
              id: "contents",
              shape: {
                type: "cylinder" as const,
                radius: difference<AutoMovieArchetypeBarrel.Dimension>(radius, wall),
                height: contents.depth ?? difference<AutoMovieArchetypeBarrel.Dimension>(height, 2 * wall),
              },
              mass: { dimension: "load" as const },
              opacity: 0,
            },
          ]),
    ],
    relations: contents === undefined
      ? []
      : [{ type: "inside", things: ["contents"], of: kind }],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
      ...(contents === undefined
        ? []
        : [
            {
              parent: { part: null, offset: { y: wall } },
              child: { part: "contents", align: { y: "min" as const } },
            },
          ]),
    ],
    sites: touching([
      ...(
        [
          ["leftGrip", "max", 1],
          ["rightGrip", "min", -1],
        ] as const
      ).map(
        ([
          side,
          end,
          out,
        ]): IAutoMovieModelSite<AutoMovieArchetypeBarrel.Affordance> => ({
          id: side,
          symmetry: "none",
          at: {
            part: kind,
            align: { x: end, y: "max" },
            facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
        }),
      ),
      {
        id: "top",
        outline: "face",
        at: { part: kind, align: { y: "max" } },
      },
    ]),
    rig: { symmetries: sidesAlike([["leftGrip", "rightGrip"]]) },
    physics: {
      mass: contents === undefined ? mass : { operator: "+", left: mass, right: { dimension: "load" } },
      material: "steel", rests: "steel",
    },
  };
}
