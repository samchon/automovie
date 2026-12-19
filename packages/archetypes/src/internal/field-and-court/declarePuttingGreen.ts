import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { HALF } from "../model-laws/HALF";
import { SUM } from "../model-laws/SUM";
import { PUTTING_GREEN_CUP_DEPTH } from "./PUTTING_GREEN_CUP_DEPTH";
import { PUTTING_GREEN_CUP_DIAMETER } from "./PUTTING_GREEN_CUP_DIAMETER";
import { PUTTING_GREEN_SECTORS } from "./PUTTING_GREEN_SECTORS";

/** A square slab of turf, its top at Y = 0, with a cup sunk in its middle. */
export function declarePuttingGreen(
  dimensions: IAutoMovieModelDimensions<"side">,
  id: string | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypePuttingGreen.Affordance, "side"> {
  const { side } = dimensions.values as Readonly<Record<"side", number>>;
  const base: number = 0.02;
  // The slab's edges, half its drawn side to either way.
  const edge = (toward: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: toward * 0.5, powers: { side: 1 } }] },
      { side },
    );
  const low: number = edge(-1);
  const high: number = edge(1);
  const cup: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: PUTTING_GREEN_CUP_DIAMETER,
  });
  return {
    id,
    name: "putting green",
    dimensions,
    parts: [
      {
        id: "turf",
        color: "#3f8a3a",
        shape: {
          type: "extrusion",
          outer: [
            { x: low, y: low },
            { x: high, y: low },
            { x: high, y: high },
            { x: low, y: high },
          ],
          holes: [
            [
              {
                center: { x: 0, y: 0 },
                radii: { x: cup, y: cup },
                from: 0,
                to: 360,
                segments: PUTTING_GREEN_SECTORS,
              },
            ],
          ],
          depth: AutoMovieCoreModelCompiler.derive(SUM, {
            a: PUTTING_GREEN_CUP_DEPTH,
            b: base,
          }),
        },
      },
      {
        id: "cupBottom",
        color: "#e9e9e4",
        shape: {
          type: "box",
          width: PUTTING_GREEN_CUP_DIAMETER,
          height: base,
          depth: PUTTING_GREEN_CUP_DIAMETER,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, turn: { x: -90 } },
        child: { part: "turf", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { y: -PUTTING_GREEN_CUP_DEPTH } },
        child: { part: "cupBottom", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "green",
        kind: "surface",
        at: { part: null },
        width: side,
        depth: side,
      },
      { id: "cup", kind: "socket", at: { part: null } },
    ],
    // A fixed green uses a nominal assembly mass; it never moves.
    physics: { mass: 1000, material: "fabric" },
  };
}
