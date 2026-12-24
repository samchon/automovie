import type { IAutoMovieExportSource } from "@automovie/interface";

import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfCamera } from "./IGltfCamera";
import type { IGltfLight } from "./IGltfLight";
import type { IGltfNode } from "./IGltfNode";
import type { IGltfOptics } from "./IGltfOptics";

/**
 * Resolve against the selected document, never an authored node ordinal.
 * Coupled cone angles share one clock and one residual measurement.
 *
 * @see https://github.com/KhronosGroup/glTF/tree/f6925ecaa292418b810369de31949e898e81a467/extensions/2.0/Khronos/KHR_animation_pointer
 */
export function resolveGltfOptics(
  asset: IGltfAsset,
  node: IGltfNode,
  path: IAutoMovieExportSource.IChannel["path"],
  penumbra: number | undefined,
): IGltfOptics | undefined {
  const camera: number | undefined = node.camera;
  if (path === "yfov" && camera !== undefined) {
    return {
      outputs: [
        { address: `/cameras/${camera}/perspective/yfov`, type: "SCALAR" },
      ],
      metric: "angle-rad",
      width: 1,
      apply: (value: number[]): void => {
        const current: IGltfCamera = asset.cameras[camera]!;
        asset.cameras[camera] = { ...current, perspective: { ...current.perspective, yfov: value[0]! } };
      },
    };
  }
  const index: number | undefined = node.extensions?.KHR_lights_punctual.light;
  if (index === undefined) return undefined;
  const light: IGltfLight = asset.lights[index]!;
  const prefix: `/${string}/` = `/extensions/KHR_lights_punctual/lights/${index}/`;
  if (path === "coneAngle" && light.spot && penumbra !== undefined) return {
    outputs: [
      { address: `${prefix}spot/outerConeAngle`, type: "SCALAR" },
      { address: `${prefix}spot/innerConeAngle`, type: "SCALAR" },
    ],
    metric: "angle-rad", width: 2,
    apply: (value: number[]): void => {
      asset.lights[index] = { ...asset.lights[index]!,
        spot: { outerConeAngle: value[0]!, innerConeAngle: value[1]! } };
    },
  };
  if (path === "color") return {
    outputs: [{ address: `${prefix}${path}`, type: "VEC3" }],
    width: 3, metric: "linear-rgb",
    apply: (value: number[]): void => {
      asset.lights[index] = { ...asset.lights[index]!, color: value };
    },
  };
  if (path !== "intensity" && !(path === "range" &&
    light.range !== undefined))
    return undefined;
  return {
    outputs: [{ address: `${prefix}${path}`, type: "SCALAR" }],
    width: 1,
    metric: path === "range"
      ? "position-m"
      : light.type === "directional"
        ? "illuminance-lux"
        : "intensity-cd",
    apply: (value: number[]): void => {
      asset.lights[index] = { ...asset.lights[index]!, [path]: value[0]! };
    },
  };
}
