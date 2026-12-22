import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/** The leaf's rise for each unit it reaches out. */
const RISE: number = 0.5;

/** The upper pair of leaves as a share of the lower pair's size. */
const UPPER: number = 0.75;

/**
 * A young plant in its root ball: the soil the roots hold, one stem and two
 * crossed pairs of pointed leaves.
 *
 * @param soil The root ball's bottom, top and radii.
 * @returns Its parts, their places and the stem's grip.
 */
export function declareRootedShoot(
  soil: Readonly<{
    floor: Value;
    top: Value;
    bottomRadius: Value;
    topRadius: Value;
  }>,
): Readonly<{
  parts: readonly Node<IAutoMovieModelElement>[];
  connections: readonly Node<IAutoMovieModelConnection>[];
  stem: Node<IAutoMovieModelSite<"stem">>;
}> {
  const stemHeight = { dimension: "stemHeight" } as const;
  const stemDiameter = { dimension: "stemDiameter" } as const;
  const leafLength = { dimension: "leafLength" } as const;
  const leafWidth = { dimension: "leafWidth" } as const;
  const stemRadius = scaled(0.5, stemDiameter);
  const stemTop = sum(soil.top, stemHeight);
  const leaves = [
    { id: "leafLeft", size: 1, up: 0.7, x: 1, z: 0 },
    { id: "leafRight", size: 1, up: 0.7, x: -1, z: 0 },
    { id: "leafFront", size: UPPER, up: 0.95, x: 0, z: 1 },
    { id: "leafBack", size: UPPER, up: 0.95, x: 0, z: -1 },
  ] as const;
  return {
    parts: [
      {
        id: "rootball",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: soil.floor, outer: soil.bottomRadius },
            { y: soil.top, outer: soil.topRadius },
          ],
        },
        color: "#4a3323",
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: stemRadius,
          from: { part: null, offset: { y: soil.top } },
          to: { part: null, offset: { y: stemTop } },
        },
        color: "#6da84a",
      },
      ...leaves.map(
        (leaf): Node<IAutoMovieModelElement> => ({
          id: leaf.id,
          shape: {
            type: "extrusion",
            // The leaf runs along X from its foot, its width along Y.
            outer: [
              { x: 0, y: scaled(-0.05 * leaf.size, leafWidth) },
              {
                x: scaled(0.2 * leaf.size, leafLength),
                y: scaled(-0.38 * leaf.size, leafWidth),
              },
              {
                x: scaled(0.42 * leaf.size, leafLength),
                y: scaled(-0.5 * leaf.size, leafWidth),
              },
              {
                x: scaled(0.72 * leaf.size, leafLength),
                y: scaled(-0.32 * leaf.size, leafWidth),
              },
              { x: scaled(leaf.size, leafLength), y: 0 },
              {
                x: scaled(0.72 * leaf.size, leafLength),
                y: scaled(0.32 * leaf.size, leafWidth),
              },
              {
                x: scaled(0.42 * leaf.size, leafLength),
                y: scaled(0.5 * leaf.size, leafWidth),
              },
              {
                x: scaled(0.2 * leaf.size, leafLength),
                y: scaled(0.38 * leaf.size, leafWidth),
              },
              { x: 0, y: scaled(0.05 * leaf.size, leafWidth) },
            ],
            depth: scaled(0.04, leafWidth),
          },
          color: "#4f8b3a",
        }),
      ),
    ],
    connections: leaves.map(
      (leaf): Node<IAutoMovieModelConnection> => ({
        parent: {
          part: null,
          offset: {
            x: scaled(leaf.x, stemRadius),
            y: sum(soil.top, scaled(leaf.up, stemHeight)),
            z: scaled(leaf.z, stemRadius),
          },
          facing: {
            out: { x: leaf.z, y: 0, z: -leaf.x },
            along: { x: leaf.x, y: RISE, z: leaf.z },
          },
        },
        child: { part: leaf.id },
      }),
    ),
    stem: {
      id: "stem",
      kind: "handle",
      symmetry: "round",
      at: {
        part: "stem",
        align: { y: "min" },
        offset: { y: scaled(0.3, stemHeight) },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "precision",
      aperture: stemDiameter,
      length: scaled(0.6, stemHeight),
    },
  };
}
