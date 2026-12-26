import type { IAutoMovieTransform } from "@automovie/interface";
import type { Node, vec3, vec4 } from "@gltf-transform/core";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/**
 * A node's local translation, rotation and scale as one TRS record.
 *
 * Any non-finite component is replaced with its identity value and reported
 * when `at` and `findings` are provided.
 */
export function readGltfNodeTransform(
  node: Node,
  at?: string,
  findings?: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieTransform {
  const t: vec3 = node.getTranslation();
  const r: vec4 = node.getRotation();
  const s: vec3 = node.getScale();
  const finiteT: boolean =
    Number.isFinite(t[0]) && Number.isFinite(t[1]) && Number.isFinite(t[2]);
  if (!finiteT && at !== undefined && findings !== undefined)
    findings.push({
      path: `${at}.translation`,
      reason: "The translation holds a non-finite number. The zero translation was used.",
    });
  const finiteR: boolean =
    Number.isFinite(r[0]) &&
    Number.isFinite(r[1]) &&
    Number.isFinite(r[2]) &&
    Number.isFinite(r[3]);
  if (!finiteR && at !== undefined && findings !== undefined)
    findings.push({
      path: `${at}.rotation`,
      reason: "The rotation holds a non-finite number. The identity rotation was used.",
    });
  const finiteS: boolean =
    Number.isFinite(s[0]) && Number.isFinite(s[1]) && Number.isFinite(s[2]);
  if (!finiteS && at !== undefined && findings !== undefined)
    findings.push({
      path: `${at}.scale`,
      reason: "The scale holds a non-finite number. The unit scale was used.",
    });
  return {
    translation: finiteT ? { x: t[0], y: t[1], z: t[2] } : { x: 0, y: 0, z: 0 },
    rotation: finiteR
      ? { x: r[0], y: r[1], z: r[2], w: r[3] }
      : { x: 0, y: 0, z: 0, w: 1 },
    scale: finiteS ? { x: s[0], y: s[1], z: s[2] } : { x: 1, y: 1, z: 1 },
  };
}
