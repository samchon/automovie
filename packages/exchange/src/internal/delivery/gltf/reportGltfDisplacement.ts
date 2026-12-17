import type { IAutoMovieExportOutcome } from "@automovie/interface";

import type { IGltfNode } from "./IGltfNode";
import type { IGltfTrack } from "./IGltfTrack";

/**
 * Bound each rotation's contribution at observed source poses only.
 *
 * Follow ACL's leaves-first propagation of the longest descendant path
 * (https://github.com/nfrechette/acl/blob/develop/includes/acl/compression/impl/rigid_shell_utils.h).
 * Use node origins, excluding skin and surface offsets. Independent maxima
 * can overestimate reach when joints bend or peak at different times.
 */
export function reportGltfDisplacement(
  nodes: readonly IGltfNode[],
  tracks: readonly IGltfTrack[],
  samples: ReadonlyMap<number, number[][]> | undefined,
  rotations: ReadonlyMap<number, number>,
  outcomes: IAutoMovieExportOutcome[],
): void {
  const length: Float64Array = new Float64Array(nodes.length);
  const scale: Float64Array = new Float64Array(nodes.length);
  for (const [i, node] of nodes.entries()) {
    const { matrix: m, translation: t, scale: s } = node;
    length[i] =
      m ? Math.hypot(m[12]!, m[13]!, m[14]!) : t ? Math.hypot(...t) : 0;
    // Static matrices are composed TRS. Their column lengths recover the
    // axis scales. The largest singular value bounds every direction.
    scale[i] = m ? Math.max(Math.hypot(m[0]!, m[1]!, m[2]!), Math.hypot(m[4]!, m[5]!, m[6]!),
      Math.hypot(m[8]!, m[9]!, m[10]!)) : s ? Math.max(...s) : 1;
  }
  let adaptive: number = 0;
  for (const track of tracks) {
    const { channel, observations, node } = track;
    const slot: number = channel.interpolation === "sampled" ? adaptive++ : -1;
    if (channel.path !== "translation" && channel.path !== "scale") continue;
    // Animated properties replace their defaults. Adaptive rows already
    // include keys, while direct channels retain off-key values separately.
    const translation: boolean = channel.path === "translation";
    let maximum: number = 0;
    if (slot >= 0) {
      for (const frame of samples!.values()) observe(frame[slot]!, 0);
    } else {
      for (const value of track.keys.values()) observe(value, 0);
      if (observations)
        for (let row: number = 0; row < track.observed!; row += 4)
          observe(observations, row + 1);
    }
    if (translation) length[node] = maximum;
    else scale[node] = maximum;

    function observe(value: ArrayLike<number>, offset: number): void {
      const x: number = value[offset]!;
      const y: number = value[offset + 1]!;
      const z: number = value[offset + 2]!;
      maximum =
        Math.max(maximum, translation ? Math.hypot(x, y, z) : Math.max(x, y, z));
    }
  }
  // Parents precede children. Each edge translation is in its parent's
  // frame, so only the scales through that parent act on the edge.
  for (const [i, node] of nodes.entries())
    for (const child of node.children ?? []) {
      length[child] = length[child]! * scale[i]!;
      scale[child] = scale[child]! * scale[i]!;
    }
  const reach: Float64Array = new Float64Array(nodes.length);
  for (let i: number = nodes.length - 1; i >= 0; --i)
    for (const child of nodes[i]!.children ?? [])
      reach[i] = Math.max(reach[i]!, length[child]! + reach[child]!);
  for (const [node, index] of rotations) {
    const outcome: IAutoMovieExportOutcome = outcomes[index]!;
    const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
    if (evidence.type !== "measured") continue;
    // A point perpendicular to the rotation axis travels the longest chord.
    const displacement: number = reach[node]! *
      (2 *
      Math.sin(evidence.maximum / 2));
    if (!Number.isFinite(displacement)) continue;
    outcomes[index] = { ...outcome, evidence: [{ ...evidence, witness: [
      ...evidence.witness, "sampled-node-origin-reach-m", String(reach[node]),
      "sampled-node-origin-rotation-displacement-limit-m", String(displacement),
    ] }] };
  }
}
