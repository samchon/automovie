import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";
import type { ITreeChoices } from "./ITreeChoices";
import { TREE_BREAST_HEIGHT } from "./TREE_BREAST_HEIGHT";
import { TREE_DIVERGENCE } from "./TREE_DIVERGENCE";
import { TREE_JENKINS } from "./TREE_JENKINS";
import { TREE_OAK_LEAF } from "./TREE_OAK_LEAF";
import { TREE_OAK_WOOD } from "./TREE_OAK_WOOD";
import { TREE_RUPTURE } from "./TREE_RUPTURE";
import { TREE_SEAT_OUT } from "./TREE_SEAT_OUT";

/**
 * A round trunk to the crown base, a ball of a crown above it and, when asked
 * for, level branches that wind up the trunk.
 *
 * The diameter gives the dry mass and the stem's share of it by the species'
 * biomass equations; moisture adds to the mass. A branch weighs as the trunk's
 * wood does per volume, and the crown takes what is left.
 */
export function declareTree(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeTree.Dimension,
    ITreeChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTree.Affordance,
  AutoMovieArchetypeTree.Dimension
> {
  const {
    height,
    dbh,
    crownBase,
    moisture,
    branches,
    branchHeight,
    branchGap,
    branchDiameter,
    branchLength,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTree.Dimension, number>
  >;
  const { kind } = dimensions.choices;
  const { b0, b1, stemWood, stemBark } = TREE_JENKINS[kind];
  const centimetres: number = dbh / AutoMovieArchetypeUnits.CENTIMETRE;
  const stem: number =
    Math.exp(stemWood[0] + stemWood[1] / centimetres) +
    Math.exp(stemBark[0] + stemBark[1] / centimetres);
  const total: number =
    Math.exp(b0 + b1 * Math.log(centimetres)) * (1 + moisture);
  const base: number = height * crownBase;
  const radius: number = dbh / 2;
  const bark: string = "#6b4a2b";
  const leaf: string = "#4f6b3a";
  const oak: boolean = kind === "whiteOak";
  // The branches wind up the trunk, each turned the divergence from the last
  // and a gap higher, the first at the branch height.
  const bears = {
    rupture: TREE_RUPTURE[kind],
    root: { part: null, reach: { z: radius } },
  } as const;
  const limbs: IAutoMovieModelElement[] =
    branches === 0
      ? []
      : [
          {
            id: "branch",
            color: bark,
            density: { as: "trunk" },
            shape: {
              type: "strut",
              radius: branchDiameter / 2,
              from: { part: null },
              to: { part: null, reach: { z: radius + branchLength } },
            },
          },
        ];
  return {
    id,
    name: kind === "whiteOak" ? "white oak" : "Douglas-fir",
    dimensions,
    parts: [
      {
        id: "trunk",
        color: bark,
        mass: stem * total,
        shape: { type: "cylinder", radius, height: base },
      },
      ...limbs,
      {
        id: "crown",
        color: leaf,
        // The drawn oak replaces the ball; the ball keeps the crown's mass and
        // collider and draws nothing.
        ...(oak ? { opacity: 0 } : {}),
        shape: { type: "sphere", radius: (height - base) / 2 },
      },
      ...(oak
        ? [
            {
              id: "wood",
              color: bark,
              density: 0,
              shape: {
                type: "growth",
                ...TREE_OAK_WOOD,
                height: height - base,
                radius,
              },
            } satisfies IAutoMovieModelElement,
            {
              id: "leaves",
              color: leaf,
              shape: {
                type: "foliage",
                seed: TREE_OAK_LEAF.seed,
                blade: {
                  length: TREE_OAK_LEAF.length,
                  widths: [
                    { at: 0, width: 0 },
                    { at: TREE_OAK_LEAF.widest, width: TREE_OAK_LEAF.width },
                    { at: 1, width: 0 },
                  ],
                  bend: 0,
                  rows: 2,
                },
                place: { type: "twigs", part: "wood", ...TREE_OAK_LEAF.twigs },
                vary: { size: TREE_OAK_LEAF.vary },
              },
            } satisfies IAutoMovieModelElement,
          ]
        : []),
    ],
    repeats:
      branches === 0
        ? []
        : [
            {
              parts: ["branch"],
              separator: "",
              at: { part: null, offset: { y: branchHeight } },
              course: {
                type: "helix",
                angle: TREE_DIVERGENCE,
                rise: branchGap,
              },
              count: branches,
              sites: [
                {
                  id: "branch",
                  kind: "bar",
                  materialPart: "branch",
                  at: {
                    part: null,
                    turn: { y: -90 },
                    reach: { x: radius + branchLength / 2 },
                  },
                  length: branchLength,
                  radius: branchDiameter / 2,
                  bears,
                },
                {
                  id: "seat",
                  kind: "seat",
                  materialPart: "branch",
                  at: {
                    part: null,
                    reach: {
                      y: branchDiameter / 2,
                      z: radius + TREE_SEAT_OUT,
                    },
                  },
                  astride: true,
                  width: branchDiameter,
                  depth: TREE_SEAT_OUT,
                  bears,
                },
              ],
            },
          ],
    connections: [
      { parent: { part: null }, child: { part: "trunk", align: { y: "min" } } },
      {
        parent: { part: "trunk", align: { y: "max" } },
        child: { part: "crown", align: { y: "min" } },
      },
      ...(oak
        ? [
            {
              parent: { part: "trunk", align: { y: "max" } },
              child: { part: "wood", align: { y: "min" } },
            } satisfies IAutoMovieModelConnection,
          ]
        : []),
    ],
    sites: [
      ...(branches === 0
        ? []
        : [
            {
              id: "bole" as const,
              kind: "bar" as const,
              at: {
                part: "trunk",
                facing: {
                  out: { x: 0, y: 0, z: 1 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              length: base,
              radius,
            },
          ]),
      {
        id: "trunk",
        kind: "surface",
        direction: "normal",
        at: {
          part: "trunk",
          align: { y: "min", z: "max" },
          offset: { y: TREE_BREAST_HEIGHT },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: {
      mass: total,
      material: "wood",
    },
  };
}
