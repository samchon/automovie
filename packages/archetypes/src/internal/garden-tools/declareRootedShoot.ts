import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * A young plant in its root ball: the soil the roots hold, one stem and whorls
 * of pointed leaves, each evenly round the stem.
 *
 * @param soil The root ball's bottom, top and radii.
 * @param form The plant's whorls, leaf outline and held length.
 * @param color Colors of soil, stem and leaf.
 * @returns Its parts, their places, the stem's grip and the leaves' part ids.
 */
export function declareRootedShoot(
  soil: Readonly<{
    floor: Value;
    top: Value;
    bottomRadius: Value;
    topRadius: Value;
  }>,
  form: AutoMovieArchetypeGardenTool.ISeedlingPlugForm,
  color: Readonly<Record<"soil" | "stem" | "leaf", string>>,
): Readonly<{
  parts: readonly Node<IAutoMovieModelElement>[];
  repeats: readonly Node<IAutoMovieModelRepeat>[];
  connections: readonly Node<IAutoMovieModelConnection>[];
  stem: Node<IAutoMovieModelSite<"stem">>;
  leaves: readonly string[];
}> {
  const stemHeight = { dimension: "stemHeight" } as const;
  const stemDiameter = { dimension: "stemDiameter" } as const;
  const leafLength = { dimension: "leafLength" } as const;
  const leafWidth = { dimension: "leafWidth" } as const;
  const stemRadius = scaled(0.5, stemDiameter);
  const name = (whorl: number): string => `leaf-${whorl}`;
  /** One edge of a leaf from its foot to the last point before its tip. */
  const edge = (
    size: number,
    side: 1 | -1,
  ): Readonly<{ x: Value; y: Value }>[] =>
    form.leaf.map(({ along, across }) => ({
      x: scaled(scaled<Dimension>(along, size), leafLength),
      y: scaled(scaled<Dimension>(scaled<Dimension>(side, across), size), leafWidth),
    }));
  return {
    parts: [
      {
        id: "rootball",
        shape: {
          type: "tube",
          stations: [
            { y: soil.floor, outer: soil.bottomRadius },
            { y: soil.top, outer: soil.topRadius },
          ],
        },
        color: color.soil,
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: stemRadius,
          from: { part: null, offset: { y: soil.top } },
          to: { part: null, offset: { y: sum(soil.top, stemHeight) } },
        },
        color: color.stem,
      },
      ...form.whorls.map(
        ({ size }, whorl): Node<IAutoMovieModelElement> => ({
          id: name(whorl),
          shape: {
            type: "extrusion",
            // The leaf runs along X from its foot, its width along Y.
            outer: [
              ...edge(size, -1),
              { x: scaled(size, leafLength), y: 0 },
              ...edge(size, 1).reverse(),
            ],
            depth: scaled(form.leafThickness, leafWidth),
          },
          color: color.leaf,
        }),
      ),
    ],
    repeats: form.whorls.map(
      ({ count, turn }, whorl): Node<IAutoMovieModelRepeat> => ({
        parts: [name(whorl)],
        at: { part: null, turn: { y: turn } },
        course: { type: "circle" },
        count,
      }),
    ),
    // Each whorl's first leaf points along `+Z` before the whorl's own turn.
    connections: form.whorls.map(
      ({ up }, whorl): Node<IAutoMovieModelConnection> => ({
        parent: {
          part: null,
          offset: {
            y: sum(soil.top, scaled(up, stemHeight)),
            z: stemRadius,
          },
          facing: {
            out: { x: 1, y: 0, z: 0 },
            along: { x: 0, y: form.leafRise, z: 1 },
          },
        },
        child: { part: name(whorl) },
      }),
    ),
    stem: {
      id: "stem",
      symmetry: "round",
      at: {
        part: "stem",
        align: { y: "min" },
        offset: { y: scaled(scaled<Dimension>(0.5, form.hold), stemHeight) },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      aperture: stemDiameter,
      length: scaled(form.hold, stemHeight),
    },
    leaves: form.whorls.map((_, whorl) => name(whorl)),
  };
}
type Dimension = AutoMovieArchetypeGardenTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;
