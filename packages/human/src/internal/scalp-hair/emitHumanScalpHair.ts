import type { IAutoMovieMesh } from "@automovie/interface";

import { HUMAN_HAIR_STROKES } from "../hair-material/HUMAN_HAIR_STROKES";

/**
 * Scheuermann (SIGGRAPH 2004, Practical Real-Time Hair Rendering and
 * Shading) represents bundles with opacity-mapped patches. Here the UV
 * map is affine, so the exact stroke triangles also fit on the same plane.
 * Direct mode uses those triangles without sampling the opacity texture.
 */
export function emitHumanScalpHair(
  frames: Float64Array,
  representation: "cards" | "direct",
  bundles: 1 | 3 = 1,
): IAutoMovieMesh {
  const cards: boolean = representation === "cards";
  const roots: number = frames.length / 12;
  const size: number = cards ? 4 : 3 * HUMAN_HAIR_STROKES.length / bundles;
  const positions: number[] = new Array(3 * size * roots);
  const normals: number[] = new Array(positions.length);
  const uvs: number[] = new Array(2 * size * roots);
  const indices: number[] = new Array((cards ? 6 : size) * roots);
  if (cards) {
    for (let i: number = 0; i < bundles; ++i) {
      const start: number = 8 * i;
      const left: number = i / bundles;
      const right: number = (i + 1) / bundles;
      uvs[start] = left;
      uvs[start + 1] = 0;
      uvs[start + 2] = right;
      uvs[start + 3] = 0;
      uvs[start + 4] = right;
      uvs[start + 5] = 1;
      uvs[start + 6] = left;
      uvs[start + 7] = 1;
    }
  } else {
    let j: number = 0;
    for (const { left, right, tip } of HUMAN_HAIR_STROKES) {
      uvs[j++] = left;
      uvs[j++] = 0;
      uvs[j++] = right;
      uvs[j++] = 0;
      uvs[j++] = (left + right) / 2;
      uvs[j++] = tip;
    }
  }
  let index: number = 0;
  for (let root: number = 0; root < roots; ++root) {
    const start: number = root * size;
    const frame: number = 12 * root;
    const group: number = root % bundles;
    const uv: number = 2 * group * size;
    for (let i: number = 0; i < size; ++i) {
      const vertex: number = start + i;
      const u: number = uvs[uv + 2 * i];
      const v: number = uvs[uv + 2 * i + 1];
      const across: number = u * bundles - group - 0.5;
      uvs[2 * vertex] = u;
      uvs[2 * vertex + 1] = v;
      for (let k: number = 0; k < 3; ++k) {
        const axis: number = frame + k;
        positions[3 * vertex + k] =
          frames[axis] + across * frames[axis + 3] + v * frames[axis + 6];
        normals[3 * vertex + k] = frames[axis + 9];
      }
      if (cards && i === 3) {
        indices[index++] = start;
        indices[index++] = start + 2;
      }
      indices[index++] = vertex;
    }
  }

  // Vertex upload narrows to float32. A finite but unresolvable width,
  // length or translation can collapse or invert an otherwise valid face.
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i];
    const b: number = 3 * indices[i + 1];
    const c: number = 3 * indices[i + 2];
    const x: number = Math.fround(positions[a]);
    const y: number = Math.fround(positions[a + 1]);
    const z: number = Math.fround(positions[a + 2]);
    const bx: number = Math.fround(positions[b]) - x;
    const by: number = Math.fround(positions[b + 1]) - y;
    const bz: number = Math.fround(positions[b + 2]) - z;
    const cx: number = Math.fround(positions[c]) - x;
    const cy: number = Math.fround(positions[c + 1]) - y;
    const cz: number = Math.fround(positions[c + 2]) - z;
    const area: number =
      (by * cz - bz * cy) * normals[a] +
      (bz * cx - bx * cz) * normals[a + 1] +
      (bx * cy - by * cx) * normals[a + 2];
    if (!(area > 0 && Number.isFinite(area)))
      throw new RangeError("Scalp triangle lost orientation in float32.");
  }
  return { positions, normals, uvs, indices, skin: null };
}
