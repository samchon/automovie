import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBarrel } from "../../models/furniture/AutoMovieArchetypeBarrel";
import { difference } from "../authored-measures/difference";
import { figureOptions } from "../authored-measures/figureOptions";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { columnDensity } from "../vessel-contents/columnDensity";
import { contentsOf } from "../vessel-contents/contentsOf";
import { BARREL_BANDS } from "./BARREL_BANDS";
import { BARREL_DRUMS } from "./BARREL_DRUMS";
import { BARREL_LOOKS } from "./BARREL_LOOKS";
import { BARREL_UNITS } from "./BARREL_UNITS";
import { BARREL_WALLS } from "./BARREL_WALLS";

/**
 * An upright closed barrel with its axis along model `+Y`: a thin wall with two
 * heads, and what it holds, which stays level inside it while the barrel tilts.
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
  const inner = difference<AutoMovieArchetypeBarrel.Dimension>(radius, wall);
  const hollow = difference<AutoMovieArchetypeBarrel.Dimension>(height, 2 * wall);
  const depth =
    contents?.depth === undefined
      ? hollow
      : sum<AutoMovieArchetypeBarrel.Dimension>(
          contents.depth,
          scaled(0, height),
        );
  const held =
    contents === undefined
      ? null
      : contentsOf<AutoMovieArchetypeBarrel.Dimension>({
          id: "contents",
          shape: { type: "cylinder", radius: inner, height: hollow },
          color: contents.color ?? color ?? looks.color,
          on: { part: null, offset: { y: wall } },
          share: { operator: "/", left: depth, right: hollow },
          density: columnDensity<AutoMovieArchetypeBarrel.Dimension>(
            { dimension: "load" },
            inner,
            depth,
          ),
        });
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
    constraints:
      contents?.depth === undefined
        ? []
        : [
            {
              terms: { height: 1 },
              minimum: contents.depth + 2 * wall,
              reason: "The contents stand between the two heads.",
            },
          ],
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
                      options: figureOptions<"height" | "mass">(
                        BARREL_DRUMS.steelDrum,
                      ),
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
      ...(held?.parts ?? []),
    ],
    // The drum is drawn closed, round what stands in it.
    fits: held === null ? [] : [{ parts: [kind, "contents"], depth: radius }],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
      ...(held?.connections ?? []),
    ],
    ...(held === null ? {} : { outputs: held.outputs }),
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
    rig: { ...held?.rig, symmetries: sidesAlike([["leftGrip", "rightGrip"]]) },
    physics: {
      mass,
      material: "steel", rests: "steel",
    },
  };
}
