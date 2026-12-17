import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeLariat } from "../../sport/equipment/AutoMovieArchetypeLariat";
import { LARIAT_COIL } from "./LARIAT_COIL";
import { LARIAT_COIL_SLACK } from "./LARIAT_COIL_SLACK";
import { LARIAT_HONDO } from "./LARIAT_HONDO";
import { LARIAT_SEGMENTS } from "./LARIAT_SEGMENTS";

/**
 * A loop, the hondo it runs through at its +Z point, the spoke to the swinging
 * hand and, beyond the hand, the rest of the rope wound in coils.
 */
export function declareLariat(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeLariat.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLariat.Affordance,
  AutoMovieArchetypeLariat.Dimension
> {
  const { length, diameter, loop, spoke, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeLariat.Dimension, number>
    >;
  const rope: string = "#c9b48a";
  const radius: number = diameter / 2;
  const eye: number = loop / 2;
  const knot: number = eye + LARIAT_HONDO;
  const hand: number = knot + spoke;
  return {
    id,
    name: "lariat",
    dimensions,
    parts: [
      {
        id: "loop",
        color: rope,
        shape: {
          type: "torus",
          radius: eye,
          tube: radius,
          segments: LARIAT_SEGMENTS,
        },
      },
      {
        id: "hondo",
        color: "#b09a70",
        shape: {
          type: "strut",
          radius: radius * 1.5,
          from: { part: null, offset: { y: radius, z: eye } },
          to: { part: null, offset: { y: radius, z: knot } },
        },
      },
      {
        id: "spoke",
        color: rope,
        shape: {
          type: "strut",
          radius,
          from: { part: "hondo", align: { z: "max" } },
          to: { part: null, offset: { y: radius, z: hand } },
        },
      },
      {
        // The tail, wound in whole turns that lie one on another.
        id: "coil",
        color: rope,
        shape: {
          type: "torus",
          radius: LARIAT_COIL,
          tube: radius,
          segments: LARIAT_SEGMENTS,
          winds: { length, after: ["loop", "hondo", "spoke"] },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "loop", align: { y: "min" } } },
      {
        parent: {
          part: "spoke",
          align: { y: "min", z: "max" },
          offset: { z: LARIAT_COIL_SLACK + LARIAT_COIL },
        },
        child: { part: "coil", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "spoke",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "spoke",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: 2 * diameter,
        length: 0.1,
      },
      {
        id: "coils",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "spoke",
          align: { z: "max" },
          offset: { z: LARIAT_COIL_SLACK },
        },
        grip: "power",
        aperture: 4 * diameter,
        length: 0.1,
      },
      {
        id: "hondo",
        kind: "surface",
        direction: "along",
        at: {
          part: null,
          offset: { y: radius, z: eye },
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
      },
      {
        id: "loop",
        kind: "surface",
        direction: "normal",
        at: { part: null, offset: { y: radius } },
        width: loop,
      },
    ],
    physics: { mass, material: "fabric" },
  };
}
