import type { IAutoMovieExportSource } from "@automovie/interface";

import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfCamera } from "./IGltfCamera";
import type { IGltfLight } from "./IGltfLight";
import type { IGltfNode } from "./IGltfNode";
import type { IGltfOptics } from "./IGltfOptics";
import { fitsGltfProjection } from "./fitsGltfProjection";
import { fitsGltfSpot } from "./fitsGltfSpot";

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
    const { aspectRatio, znear, zfar } = asset.cameras[camera]!.perspective;
    return {
      pointer: `/cameras/${camera}/perspective/yfov`,
      metric: "angle-rad",
      width: 1,
      prepare: (value: number[]): boolean =>
        fitsGltfProjection(
          Math.fround(value[0]!),
          Math.fround(aspectRatio),
          Math.fround(znear),
          Math.fround(zfar),
        ),
      apply: (value: number[]): void => {
        const current: IGltfCamera = asset.cameras[camera]!;
        asset.cameras[camera] = { ...current, perspective: { ...current.perspective, yfov: value[0]! } };
      },
    };
  }
  const index: number | undefined = node.extensions?.KHR_lights_punctual.light;
  if (index === undefined) return undefined;
  const light: IGltfLight = asset.lights[index]!;
  const prefix: string = `/extensions/KHR_lights_punctual/lights/${index}/`;
  if (path === "coneAngle" && light.spot && penumbra !== undefined) return {
    pointer: prefix + "spot/outerConeAngle", inner: prefix + "spot/innerConeAngle",
    metric: "angle-rad", width: 2,
    prepare: (value: number[]): boolean => {
      const outer: number = value[0]!;
      const inner: number = outer * (1 - penumbra);
      value.push(inner);
      return Math.fround(outer) <= Math.PI / 2 && fitsGltfSpot(outer, inner);
    },
    apply: (value: number[]): void => {
      asset.lights[index] = { ...asset.lights[index]!,
        spot: { outerConeAngle: value[0]!, innerConeAngle: value[1]! } };
    },
  };
  if (path === "color") return {
    pointer: prefix + path, width: 3, metric: "linear-rgb",
    prepare: (value: number[]): boolean => value.every(
      (v: number): boolean => v === 0 || (v <= 1 && Math.fround(v) > 0),
    ),
    apply: (value: number[]): void => {
      asset.lights[index] = { ...asset.lights[index]!, color: value };
    },
  };
  if (path !== "intensity" && !(path === "range" &&
    light.range !== undefined))
    return undefined;
  return {
    pointer: prefix + path,
    width: 1,
    metric: path === "range"
      ? "position-m"
      : light.type === "directional"
        ? "illuminance-lux"
        : "intensity-cd",
    prepare: (value: number[]): boolean => (path === "intensity" && value[0] === 0) || Math.fround(value[0]!) > 0,
    apply: (value: number[]): void => {
      asset.lights[index] = { ...asset.lights[index]!, [path]: value[0]! };
    },
  };
}
