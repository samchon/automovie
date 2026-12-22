import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/**
 * A compact camera with a grip bar and a lens barrel.
 *
 * The round bar is as thick as the body and stands on the photographer's right,
 * at `-X`. The barrel on the front is 70% of the height across.
 *
 * @reference Canon India, article 8000009200,
 *   https://in.canon/en/support/8000009200: the left thumb on the camera's side
 *   and the index finger under it, which place `support`.
 */
export function declareCamera(
  header: Pick<IAutoMovieModelDeclaration<string, AutoMovieArchetypeDevice.Dimension>, "type" | "id" | "location" | "draw">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCamera.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  const thickness = { dimension: "thickness" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const grip = { operator: "*", left: 0.5, right: thickness } as const;
  const out = { operator: "*", left: -0.5, right: thickness } as const;
  return {
    ...header,
    name: "compact camera",
    parts: [
      {
        id: "body",
        shape: {
          type: "box",
          width: { operator: "-", left: { dimension: "width" }, right: thickness },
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
          radius: { operator: "*", left: 0.35, right: { dimension: "height" } },
          from: { part: "body", align: { z: "max" } },
          to: { part: "body", align: { z: "max" }, offset: { z: { operator: "-", left: { dimension: "depth" }, right: thickness } } },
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
      // lower outer edge. The approach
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
          offset: { z: { operator: "*", left: 0.25, right: { dimension: "thickness" } } },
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
        width: { operator: "*", left: 0.6, right: { dimension: "width" } },
        depth: { operator: "*", left: 0.8, right: { dimension: "height" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
