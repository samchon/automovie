import type { IAutoMovieExportOutcome, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";

// ACL rigid_shell_utils.h and the exchange reportGltfDisplacement corpus.
// Propagate the longest descendant path through the sampled node origins.
// This does not bound a skin or the regions between observations.
export function reportDeliveryDisplacement(
  resources: readonly IAutoMovieFilmDeliveryPlan.IResource[], document: string, capture: IDeliveryCapture,
  rotations: ReadonlyMap<number, number>, outcomes: IAutoMovieExportOutcome[],
): boolean {
  const children: number[][] = [];
  const length: number[] = [];
  const scale: number[] = [];
  for (const resource of resources) {
    if (resource.type !== "node" || resource.path[0] !== document || resource.path[1] !== "nodes" ||
      resource.property !== "record" || typeof resource.value !== "string") continue;
    if (resource.path[2] !== String(children.length)) return false;
    const node: { matrix?: number[]; translation?: number[]; scale?: number[]; children?: number[] } = JSON.parse(resource.value);
    const { matrix: m, translation: t, scale: s } = node;
    length.push(m ? Math.hypot(m[12]!, m[13]!, m[14]!) : t ? Math.hypot(...t) : 0);
    scale.push(m ? Math.max(Math.hypot(m[0]!, m[1]!, m[2]!), Math.hypot(m[4]!, m[5]!, m[6]!),
      Math.hypot(m[8]!, m[9]!, m[10]!)) : s ? Math.max(...s) : 1);
    children.push(node.children ?? []);
  }
  if (!children.length) return true;
  let slot: number = 0;
  for (const [i, law] of capture.laws.entries()) {
    const channel: IAutoMovieFilmDeliveryPlan.IChannel = capture.channels[slot]!;
    slot += law.path === "coneAngle" ? 2 : 1;
    if (channel.type !== "node" || (law.path !== "translation" && law.path !== "scale")) continue;
    if (channel.node >= children.length) return false;
    let maximum: number = 0;
    for (const row of capture.rows) {
      const v: Float64Array = row[i]!;
      maximum = Math.max(maximum, law.path === "translation" ? Math.hypot(...v) : Math.max(...v));
    }
    if (law.path === "translation") length[channel.node] = maximum;
    else scale[channel.node] = maximum;
  }
  const parents: Set<number> = new Set();
  for (const [i, list] of children.entries()) for (const child of list) {
    if (!(Number.isSafeInteger(child) && child > i && child < children.length) || parents.has(child)) return false;
    parents.add(child);
    length[child] = length[child]! * scale[i]!;
    scale[child] = scale[child]! * scale[i]!;
  }
  const reach: Float64Array = new Float64Array(children.length);
  for (let i: number = children.length - 1; i >= 0; --i)
    for (const child of children[i]!) reach[i] = Math.max(reach[i]!, length[child]! + reach[child]!);
  for (const [node, index] of rotations) {
    const outcome: IAutoMovieExportOutcome = outcomes[index]!;
    const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
    if (evidence.type !== "measured") return false;
    const displacement: number = reach[node]! * (2 * Math.sin(evidence.maximum / 2));
    if (!Number.isFinite(displacement)) return false;
    outcomes[index] = { ...outcome, evidence: [{ ...evidence, witness: [...evidence.witness,
      "sampled-node-origin-reach-m", String(reach[node]), "sampled-node-origin-rotation-displacement-limit-m", String(displacement),
    ] }] };
  }
  return true;
}
