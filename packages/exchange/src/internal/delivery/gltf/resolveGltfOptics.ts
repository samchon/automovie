import type { IAutoMovieExportSource } from "@automovie/interface";

import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfCamera } from "./IGltfCamera";
import type { IGltfLight } from "./IGltfLight";
import type { IGltfMaterial } from "./IGltfMaterial";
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
    const current: IGltfCamera = asset.cameras[camera]!;
    if (current.type !== "perspective") return undefined;
    return {
      outputs: [
        { address: `/cameras/${camera}/perspective/yfov`, type: "SCALAR" },
      ],
      metric: "angle-rad",
      width: 1,
      apply: (value: number[]): void => {
        asset.cameras[camera] = { ...current, perspective: { ...current.perspective, yfov: value[0]! } };
      },
    };
  }
  const panel: number | undefined =
    node.mesh === undefined
      ? undefined
      : asset.meshes[node.mesh]![0]!.material;
  // Only the panel of an area light has a strength of its emission.
  if (
    panel !== undefined &&
    asset.materials[panel]?.extensions?.KHR_materials_emissive_strength
  ) {
    const strength: string = "KHR_materials_emissive_strength";
    if (path !== "color" && path !== "intensity") return undefined;
    return {
      outputs: [
        path === "color"
          ? { address: `/materials/${panel}/emissiveFactor`, type: "VEC3" }
          : {
              address: `/materials/${panel}/extensions/${strength}/emissiveStrength`,
              type: "SCALAR",
            },
      ],
      metric: path === "color" ? "linear-rgb" : "scale",
      width: path === "color" ? 3 : 1,
      apply: (value: number[]): void => {
        const current: IGltfMaterial = asset.materials[panel]!;
        asset.materials[panel] =
          path === "color"
            ? { ...current, emissiveFactor: value }
            : {
                ...current,
                extensions: {
                  ...current.extensions,
                  [strength]: { emissiveStrength: value[0]! },
                },
              };
      },
    };
  }
  const index: number | undefined = node.extensions?.KHR_lights_punctual?.light;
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
