import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/** How far the lens barrel stands before the body, metres. */
const BARREL: number = 0.02;

/**
 * A body with a round grip bar of its own thickness down the photographer's
 * right, at `-X`, and the lens barrel on its front, 70% of its height across.
 */
export function declareCamera(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDevice.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCamera.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDevice.Dimension, number>
  >;
  const { height, thickness, mass } = values;
  /** A sum of drawn figures, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeDevice.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const grip: number = sum({ factor: 0.5, powers: { thickness: 1 } });
  // The bar's axis, its radius out from the body's side.
  const out: number = sum({ factor: -0.5, powers: { thickness: 1 } });
  return {
    id,
    name: "compact camera",
    dimensions,
    parts: [
      {
        id: "body",
        shape: {
          type: "box",
          width: sum(
            { factor: 1, powers: { width: 1 } },
            { factor: -1, powers: { thickness: 1 } },
          ),
          height,
          depth: thickness,
        },
        color: "#2c2f33",
      },
      {
        id: "grip",
        shape: {
          type: "strut",
          radius: grip,
          from: {
            part: "body",
            align: { x: "min", y: "min" },
            offset: { x: out },
          },
          to: {
            part: "body",
            align: { x: "min", y: "max" },
            offset: { x: out },
          },
        },
        color: "#2c2f33",
      },
      {
        id: "lens",
        shape: {
          type: "strut",
          radius: sum({ factor: 0.35, powers: { height: 1 } }),
          from: { part: "body", align: { z: "max" } },
          to: { part: "body", align: { z: "max" }, offset: { z: BARREL } },
        },
        color: "#55595f",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: grip } },
        child: { part: "body", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "button",
        kind: "button",
        at: { part: "grip", align: { y: "max" } },
        carries: [],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "grip",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: thickness,
        length: height,
      },
      // The thumb on the left side and the index finger underneath brace the
      // lower outer edge (https://in.canon/en/support/8000009200). The approach
      // is vertical, so the case's height is the aperture and the frame stands
      // at mid height. The front half of the edge leaves room for the hand ahead
      // of the photographer's face.
      {
        id: "support",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          align: { x: "max" },
          offset: { z: sum({ factor: 0.25, powers: { thickness: 1 } }) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: height,
        length: grip,
      },
      {
        id: "lens",
        kind: "surface",
        direction: "normal",
        at: {
          part: "lens",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "screen",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: sum({ factor: 0.6, powers: { width: 1 } }),
        depth: sum({ factor: 0.8, powers: { height: 1 } }),
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
