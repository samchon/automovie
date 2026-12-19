import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { combine } from "../model-laws/combine";

/**
 * The head that stands on the ground and the round shaft two hands hold above
 * it, as a broom, a mop and a shovel share them.
 *
 * `face` is the head's underside and `shaft` the whole bar above the head.
 *
 * @param head The head's width, height and depth in metres, its colour and its
 *   density beside the shaft's.
 * @param values The drawn figures, of which the tool's length places the
 *   shaft's end and the shaft diameter sizes it.
 * @param drop How far below that length the shaft ends, metres.
 */
export function declareGroundTool(
  head: {
    width: number;
    height: number;
    depth: number;
    color: string;
    density: number;
  },
  values: Readonly<Record<"length" | "shaftDiameter", number>>,
  drop: number = 0,
): {
  parts: readonly IAutoMovieModelElement[];
  connections: readonly IAutoMovieModelConnection[];
  sites: readonly IAutoMovieModelSite<"face" | "shaft">[];
} {
  const { width, height, depth, color, density } = head;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { shaftDiameter: 1 } }] },
    values,
  );
  /** The tool's length less a constant run, metres. */
  const short = (run: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 1, powers: { length: 1 } }, { factor: -run }] },
      values,
    );
  return {
    parts: [
      { id: "head", shape: { type: "box", width, height, depth }, color, density },
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: short(drop) } },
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
        aperture: values.shaftDiameter,
        length: short(combine([1, drop], [1, height])),
      },
    ],
  };
}
