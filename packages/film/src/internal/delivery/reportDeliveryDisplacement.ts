import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieExportOutcome,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import { deliveryNodes } from "./deliveryNodes";

/**
 * Propagate the longest descendant path through the sampled node origins to
 * bound rigid-shell displacement. Does not bound skins or between-sample gaps.
 *
 * @reference [ACL](https://github.com/nfrechette/acl): the error of a rigid shell
 */
export function reportDeliveryDisplacement(
  resources: readonly IAutoMovieFilmDeliveryPlan.IResource[], document: string, capture: IDeliveryCapture,
  rotations: ReadonlyMap<number, number>, outcomes: IAutoMovieExportOutcome[],
): boolean {
  const children: (readonly number[])[] = [];
  const length: number[] = [];
  const scale: number[] = [];
  const table: ReturnType<typeof deliveryNodes> = deliveryNodes(
    resources,
    document,
  );
  if (!table) return false;
  for (const node of table.nodes) {
    const { matrix: m, translation: t, scale: s } = node;
    length.push(
      m
        ? AutoMovieGeometryMath.hypot(m[12]!, m[13]!, m[14]!)
        : t
          ? AutoMovieGeometryMath.hypot(t[0]!, t[1]!, t[2]!)
          : 0,
    );
    scale.push(
      m
        ? Math.max(
            AutoMovieGeometryMath.hypot(m[0]!, m[1]!, m[2]!),
            AutoMovieGeometryMath.hypot(m[4]!, m[5]!, m[6]!),
            AutoMovieGeometryMath.hypot(m[8]!, m[9]!, m[10]!),
          )
        : s
          ? Math.max(s[0]!, s[1]!, s[2]!)
          : 1,
    );
    children.push(node.children ?? []);
  }
  if (!children.length) return true;
  let slot: number = 0;
  for (const [i, law] of capture.laws.entries()) {
    const channel: IAutoMovieFilmDeliveryPlan.IChannel = capture.channels[slot]!;
    slot += DELIVERY_PROPERTIES[law.path].streams.length;
    if (
      channel.type !== "node" ||
      (law.path !== "translation" &&
      law.path !== "scale")
    )
      continue;
    if (channel.node >= children.length) return false;
    let maximum: number = 0;
    const rows: readonly (readonly Float64Array[])[] = capture.rows;
    if (law.path === "translation") {
      for (let r: number = 0; r < rows.length; ++r) {
        const v: Float64Array = rows[r]![i]!;
        let norm: number;
        if (v.length === 3) {
          const vx: number = v[0]!;
          const vy: number = v[1]!;
          const vz: number = v[2]!;
          const sq: number = vx * vx + vy * vy + vz * vz;
          norm =
            sq >= 1e-300 && sq <= 1e300
              ? Math.sqrt(sq)
              : AutoMovieGeometryMath.hypot(vx, vy, vz);
        } else {
          norm = 0;
          for (let k: number = 0; k < v.length; ++k)
            norm = AutoMovieGeometryMath.hypot(norm, v[k]!);
        }
        if (norm > maximum) maximum = norm;
      }
      length[channel.node] = maximum;
    } else {
      for (let r: number = 0; r < rows.length; ++r) {
        const v: Float64Array = rows[r]![i]!;
        const peak: number =
          v.length === 3 ? Math.max(v[0]!, v[1]!, v[2]!) : Math.max(...v);
        if (peak > maximum) maximum = peak;
      }
      scale[channel.node] = maximum;
    }
  }
  for (const [i, list] of children.entries()) for (const child of list) {
    length[child] = length[child]! * scale[i]!;
    scale[child] = scale[child]! * scale[i]!;
  }
  const reach: Float64Array = new Float64Array(children.length);
  for (let i: number = children.length - 1; i >= 0; --i)
    for (const child of children[i]!)
      reach[i] =
      Math.max(reach[i]!, length[child]! + reach[child]!);
  for (const [node, index] of rotations) {
    const outcome: IAutoMovieExportOutcome = outcomes[index]!;
    const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
    if (evidence.type !== "measured") return false;
    const displacement: number =
      reach[node]! * (2 * AutoMovieGeometryMath.sin(evidence.maximum / 2));
    // Reject own-arithmetic overflow of the descendant displacement bound.
    if (displacement < Infinity) {
      outcomes[index] = { ...outcome, evidence: [{ ...evidence, witness: [...evidence.witness,
        "sampled-node-origin-reach-m", String(reach[node]), "sampled-node-origin-rotation-displacement-limit-m", String(displacement),
      ] }] };
    } else return false;
  }
  return true;
}
