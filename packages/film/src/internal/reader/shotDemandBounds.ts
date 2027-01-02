import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieFilmView,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { environmentRegionPoints } from "../camera/environmentRegionPoints";
import { unionWorldBounds } from "../sound-rooms/unionWorldBounds";
import { traverseEnvironmentEntries } from "./traverseEnvironmentEntries";

/**
 * Unit quaternion rotating local `+Z` to `direction` (toward the distant sky
 * source) so local `-Z` shines incident light from the source toward the scene
 * (`#8924`). Pole-safe at `-Z`.
 */
function rotationFromPlusZTo(
  direction: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const onePlusZ: number = 1 + direction.z;
  if (onePlusZ <= 1e-12) {
    return { x: 0, y: 1, z: 0, w: 0 };
  }
  return AutoMovieGeometryQuaternion.normalize({
    x: -direction.y,
    y: direction.x,
    z: 0,
    w: onePlusZ,
  });
}

/**
 * Collect world-space region bounds for every compiled environment space and
 * declared enclosed region so shot framing resolves actual region extents
 * rather than single anchor points (`#8922`).
 */
function collectEnvironmentRegions(
  stage: IAutoMovieCompiledEnvironment,
  decl: IAutoMovieEnvironmentDeclaration | null,
): readonly environmentRegionPoints.IRegionEntry[] {
  const byKey: Map<string, environmentRegionPoints.IRegionEntry> = new Map();

  // Index literal segments once. Each placement contributes to every enclosing
  // space in its original order, including spaces nested under other spaces.
  interface Branch {
    readonly children: Map<string, Branch>;
    space?: boolean;
    bounds?: IAutoMovieWorldBounds;
  }
  const root: Branch = { children: new Map() };
  const entries = stage.spaces.map(({ path }) => {
    let node = root;
    for (const part of path) {
      let next = node.children.get(part);
      if (!next) {
        next = { children: new Map() };
        node.children.set(part, next);
      }
      node = next;
    }
    node.space = true;
    return { path, node };
  });
  if (entries.length) {
    for (const { bounds, path } of stage.placements) {
      if (!bounds) continue;
      let node: Branch | undefined = root;
      for (const part of path) {
        node = node.children.get(part);
        if (!node) break;
        if (node.space)
          node.bounds = node.bounds ? unionWorldBounds(node.bounds, bounds) : bounds;
      }
    }
    for (const { path, node } of entries)
      if (node.bounds) byKey.set(JSON.stringify(path), { path, bounds: node.bounds });
  }

  if (decl !== null) {
    traverseEnvironmentEntries(decl, ({ entry, path, worldFrame, scale }) => {
      const key: string = JSON.stringify(path);
      if (byKey.has(key)) return;
      const content = entry.content;
      if (content.type !== "enclosed" || content.extrude === undefined) return;
      const { outline, base = 0, height } = content.extrude;
      const pts: readonly { readonly x: number; readonly z: number }[] =
        outline.type === "rectangle"
          ? [
              { x: outline.x * scale, z: outline.z * scale },
              {
                x: (outline.x + outline.width) * scale,
                z: outline.z * scale,
              },
              {
                x: (outline.x + outline.width) * scale,
                z: (outline.z + outline.depth) * scale,
              },
              {
                x: outline.x * scale,
                z: (outline.z + outline.depth) * scale,
              },
            ]
          : outline.vertices.map((p) => ({ x: p.x * scale, z: p.z * scale }));
      const regionFrame =
        content.frame !== undefined
          ? AutoMovieGeometryRigidTransform.prepareCompose(worldFrame)(
              content.frame,
            )
          : worldFrame;
      const toWorld = AutoMovieGeometryRigidTransform.preparePoint(regionFrame);
      const minY: number = base * scale;
      const maxY: number = (base + height) * scale;
      let minX: number = Infinity;
      let maxX: number = -Infinity;
      let wMinY: number = Infinity;
      let wMaxY: number = -Infinity;
      let minZ: number = Infinity;
      let maxZ: number = -Infinity;
      for (const pt of pts) {
        for (const y of [minY, maxY]) {
          const w = toWorld({ x: pt.x, y, z: pt.z });
          if (w.x < minX) minX = w.x;
          if (w.x > maxX) maxX = w.x;
          if (w.y < wMinY) wMinY = w.y;
          if (w.y > wMaxY) wMaxY = w.y;
          if (w.z < minZ) minZ = w.z;
          if (w.z > maxZ) maxZ = w.z;
        }
      }
      if (minX <= maxX && wMinY <= wMaxY && minZ <= maxZ) {
        byKey.set(key, {
          path,
          bounds: {
            min: { x: minX, y: wMinY, z: minZ },
            max: { x: maxX, y: wMaxY, z: maxZ },
          },
        });
      }
    });
  }

  return [...byKey.values()];
}

/**
 * Compute the conservative world AABB enclosing the 8 corners of a perspective
 * camera frustum across one or more camera poses (`#8945`). Returns `null` if
 * any projection parameter is non-positive or unbounded.
 */
function cameraFrustumWorldBounds(
  views: readonly {
    readonly camera: IAutoMovieResolvedCamera;
    readonly projection: IAutoMovieFilmView.IProjection;
  }[],
): IAutoMovieWorldBounds | null {
  if (views.length === 0) return null;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const { camera, projection } of views) {
    const { left, right, bottom, top, near, far } = projection;
    if (!(near > 0 && far > near && far < Infinity &&
          left > -Infinity && right > left && right < Infinity &&
          bottom > -Infinity && top > bottom && top < Infinity)) return null;
    const ratio: number = far / near;
    const toWorld = AutoMovieGeometryRigidTransform.preparePoint(camera);
    const corners: readonly IAutoMovieVector3[] = [
      { x: left, y: bottom, z: -near },
      { x: right, y: bottom, z: -near },
      { x: left, y: top, z: -near },
      { x: right, y: top, z: -near },
      { x: left * ratio, y: bottom * ratio, z: -far },
      { x: right * ratio, y: bottom * ratio, z: -far },
      { x: left * ratio, y: top * ratio, z: -far },
      { x: right * ratio, y: top * ratio, z: -far },
    ];
    for (const corner of corners) {
      const w: IAutoMovieVector3 = toWorld(corner);
      if (!(Math.abs(w.x) < Infinity && Math.abs(w.y) < Infinity && Math.abs(w.z) < Infinity))
        return null;
      if (w.x < minX) minX = w.x;
      if (w.x > maxX) maxX = w.x;
      if (w.y < minY) minY = w.y;
      if (w.y > maxY) maxY = w.y;
      if (w.z < minZ) minZ = w.z;
      if (w.z > maxZ) maxZ = w.z;
    }
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}

export const shotDemandBounds = {
  rotationFromPlusZTo,
  collectEnvironmentRegions,
  cameraFrustumWorldBounds,
};
