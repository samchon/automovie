import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IPoseFrameTables } from "./IPoseFrameTables";
import type { IPoseFrameNode } from "./IPoseFrameNode";

/** Pack tables from nodes supplied in depth-first pre-order. */
export function preparePoseFrameTables(
  nodes: readonly IPoseFrameNode[],
): IPoseFrameTables {
  const count: number = nodes.length;
  const built: IPoseFrameTables = {
    count,
    names: nodes.map((node: IPoseFrameNode): AutoMovieHumanoidBone => node.name),
    parents: new Int32Array(count),
    spans: new Int32Array(count),
    rests: new Float64Array(4 * count),
    offsets: new Float64Array(3 * count),
  };
  for (let index: number = 0; index < count; ++index) {
    const node: IPoseFrameNode = nodes[index]!;
    built.parents[index] = node.parent;
    built.spans[index] = node.span;
    built.rests[4 * index] = node.rotation.x;
    built.rests[4 * index + 1] = node.rotation.y;
    built.rests[4 * index + 2] = node.rotation.z;
    built.rests[4 * index + 3] = node.rotation.w;
    built.offsets[3 * index] = node.translation.x;
    built.offsets[3 * index + 1] = node.translation.y;
    built.offsets[3 * index + 2] = node.translation.z;
  }
  return built;
}
