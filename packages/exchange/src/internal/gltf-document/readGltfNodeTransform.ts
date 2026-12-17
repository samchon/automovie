import type { IAutoMovieTransform } from "@automovie/interface";
import type { Node, vec3, vec4 } from "@gltf-transform/core";

/**
 * A node's local translation, rotation and scale as one TRS record.
 */
export function readGltfNodeTransform(node: Node): IAutoMovieTransform {
  const t: vec3 = node.getTranslation();
  const r: vec4 = node.getRotation();
  const s: vec3 = node.getScale();
  return {
    translation: { x: t[0], y: t[1], z: t[2] },
    rotation: { x: r[0], y: r[1], z: r[2], w: r[3] },
    scale: { x: s[0], y: s[1], z: s[2] },
  };
}
