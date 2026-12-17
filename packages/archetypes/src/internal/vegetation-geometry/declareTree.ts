import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";
import type { ITreeChoices } from "./ITreeChoices";
import { TREE_BREAST_HEIGHT } from "./TREE_BREAST_HEIGHT";
import { TREE_DIVERGENCE } from "./TREE_DIVERGENCE";
import { TREE_JENKINS } from "./TREE_JENKINS";
import { TREE_RUPTURE } from "./TREE_RUPTURE";
import { TREE_SEAT_OUT } from "./TREE_SEAT_OUT";

/**
 * A round trunk to the crown base, a ball of a crown above it and, when asked
 * for, level branches that wind up the trunk.
 *
 * The diameter gives the dry mass and the stem's share of it by the species'
 * biomass equations; moisture adds to the mass. The branches take their share
 * from the crown's, by their wood against the trunk's.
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
  const base: number = height * crownBase;
  const radius: number = dbh / 2;
  const bark: string = "#6b4a2b";
  const limbs = Array.from({ length: branches }, (_, k) => ({
    k,
    part: `branch${k}`,
    bearing: k * TREE_DIVERGENCE,
    offset: { y: branchHeight + k * branchGap },
  }));
  const limb: number =
    (stem * branchDiameter ** 2 * (radius + branchLength)) / (dbh ** 2 * base);
  return {
    id,
    name: kind === "whiteOak" ? "white oak" : "Douglas-fir",
    dimensions,
    parts: [
      {
        id: "trunk",
        color: bark,
        share: stem,
        shape: { type: "cylinder", radius, height: base },
      },
      ...limbs.map(
        ({ part, bearing, offset }): IAutoMovieModelElement => ({
          id: part,
          color: bark,
          share: limb,
          shape: {
            type: "strut",
            radius: branchDiameter / 2,
            from: { part: null, offset },
            to: {
              part: null,
              offset,
              turn: { y: bearing },
              reach: { z: radius + branchLength },
            },
          },
        }),
      ),
      {
        id: "crown",
        color: "#4f6b3a",
        share: branches === 0 ? 1 - stem : 1 - stem - branches * limb,
        shape: { type: "sphere", radius: (height - base) / 2 },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "trunk", align: { y: "min" } } },
      {
        parent: { part: "trunk", align: { y: "max" } },
        child: { part: "crown", align: { y: "min" } },
      },
    ],
    sites: [
      ...limbs.flatMap(
        ({
          k,
          part,
          bearing,
          offset,
        }): IAutoMovieModelSite<AutoMovieArchetypeTree.Affordance>[] => {
          const bears = {
            rupture: TREE_RUPTURE[kind],
            root: {
              part: null,
              offset,
              turn: { y: bearing },
              reach: { z: radius },
            },
          };
          return [
            {
              id: `branch${k}`,
              kind: "bar",
              materialPart: part,
              at: {
                part: null,
                offset,
                turn: { y: bearing - 90 },
                reach: { x: radius + branchLength / 2 },
              },
              length: branchLength,
              radius: branchDiameter / 2,
              bears,
            },
            {
              id: `seat${k}`,
              kind: "seat",
              materialPart: part,
              at: {
                part: null,
                offset,
                turn: { y: bearing },
                reach: { y: branchDiameter / 2, z: radius + TREE_SEAT_OUT },
              },
              astride: true,
              width: branchDiameter,
              depth: TREE_SEAT_OUT,
              bears,
            },
          ];
        },
      ),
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
      mass: Math.exp(b0 + b1 * Math.log(centimetres)) * (1 + moisture),
      material: "wood",
    },
  };
}
