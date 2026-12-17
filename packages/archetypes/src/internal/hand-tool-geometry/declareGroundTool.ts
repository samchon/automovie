import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

/**
 * The head that stands on the ground and the round shaft two hands hold above
 * it, as a broom, a mop and a shovel share them.
 *
 * `face` is the head's underside and `shaft` the whole bar above the head.
 *
 * @param head The head's width, height and depth in metres, its colour and its
 *   density beside the shaft's.
 * @param radius The shaft's radius, metres.
 * @param top The height of the shaft's end, metres.
 */
export function declareGroundTool(
  head: {
    width: number;
    height: number;
    depth: number;
    color: string;
    density: number;
  },
  radius: number,
  top: number,
): {
  parts: readonly IAutoMovieModelElement[];
  connections: readonly IAutoMovieModelConnection[];
  sites: readonly IAutoMovieModelSite<"face" | "shaft">[];
} {
  const { width, height, depth, color, density } = head;
  return {
    parts: [
      { id: "head", shape: { type: "box", width, height, depth }, color, density },
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: top } },
        },
        color: "#b98d5b",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "head", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        width,
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "shaft",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "two-hand",
        aperture: 2 * radius,
        length: top - height,
      },
    ],
  };
}
