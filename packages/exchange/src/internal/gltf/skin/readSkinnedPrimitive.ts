import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { readAccessor } from "../accessor/readAccessor";
import { object } from "../properties/object";
import { optionalObject } from "../properties/optionalObject";
import type { IReadSkinnedPrimitiveProps } from "./IReadSkinnedPrimitiveProps";
import type { ISkinInfluences } from "./ISkinInfluences";
import type { ISkinSet } from "./ISkinSet";
import { admitSkinSets } from "./admitSkinSets";

/**
 * Checks every vertex of a skinned primitive and returns the nodes that move one.
 *
 * All influence sets count. An influence with a negative weight or a joint that the
 * skin does not have is left out. Each kind of fault gives one finding with the
 * number of its vertices, at the first of them, and a sum that storage does not
 * explain at the vertex that misses most.
 *
 * @reference Khronos glTF 2.0 specification, section 3.7.3.3 "Skinned Mesh
 *   Attributes".
 */
export function readSkinnedPrimitive(
  props: IReadSkinnedPrimitiveProps,
): Set<number> {
  const { source, primitive, path, findings }: IReadSkinnedPrimitiveProps = props;
  const attributes: Record<string, unknown> = object(
    primitive.attributes,
    `${path}.attributes`,
  );
  const sets: ISkinSet[] = admitSkinSets(attributes, source.accessors, path);
  function record(index: number): Record<string, unknown> {
    return object(source.accessors[index], `accessors[${index}]`);
  }
  /** Elements whose bytes are present. The others are zero. */
  function stored(index: number): number {
    const { bufferView, count, sparse }: Record<string, unknown> = record(
      index,
    );
    if (bufferView !== undefined) return count as number;
    return sparse === undefined
      ? 0
      : (object(sparse, `accessors[${index}].sparse`).count as number);
  }
  if (
    optionalObject(primitive.extensions, `${path}.extensions`)
      .KHR_draco_mesh_compression !== undefined &&
    sets.some(
      ({ joints, weights }: ISkinSet): boolean =>
        stored(joints) === 0 || stored(weights) === 0,
    )
  )
    throw new ImportFault(path, "KHR_draco_mesh_compression holds the influences.");
  const vertices: number = record(
    attributes.POSITION as number,
  ).count as number;
  // Checked before the arrays are allocated, whose size the bytes then bound.
  const weighted: number = sets.reduce(
    (sum: number, { weights }: ISkinSet): number => sum + stored(weights),
    0,
  );
  if (weighted < vertices)
    throw new ImportFault(
      path,
      `At most ${weighted} of its ${vertices} vertices have a skin weight.`,
    );
  const influences: ISkinInfluences[] = sets.map(
    ({ joints, weights, step }: ISkinSet): ISkinInfluences => ({
      joints: readAccessor(source, joints),
      weights: readAccessor(source, weights),
      step,
    }),
  );
  const moving: Set<number> = new Set<number>();
  const faults: Map<string, { vertex: number; count: number }> = new Map();
  /** Counts a vertex once for each kind of fault. */
  function fault(kind: string, vertex: number, met: Set<string>): void {
    if (met.has(kind)) return;
    met.add(kind);
    const known: { vertex: number; count: number } | undefined = faults.get(
      kind,
    );
    if (known === undefined) faults.set(kind, { vertex, count: 1 });
    else ++known.count;
  }
  const named: number[] = [];
  let farthest: number = 0;
  let sumFinding: IAutoMovieGltfInspection.IFinding | null = null;
  for (let vertex: number = 0; vertex < vertices; ++vertex) {
    let met: Set<string> | undefined;
    const recordFault = (kind: string): void => {
      met ??= new Set<string>();
      fault(kind, vertex, met);
    };
    let skipped: boolean = false;
    let sum: number = 0;
    let tolerance: number = 0;
    named.length = 0;
    for (const { joints, weights, step } of influences)
      for (let at: number = vertex * 4; at < vertex * 4 + 4; ++at) {
        const weight: number = weights[at]!;
        if (weight === 0) continue;
        const place: number = joints[at]!;
        const node: number = props.joints[place] ?? -1;
        if (weight < 0) {
          skipped = true;
          recordFault(
            "a skin weight that is not positive, which was left out",
          );
          continue;
        }
        if (node === -1) {
          skipped = true;
          recordFault(
            "a joint that the skin does not have, which was left out",
          );
          continue;
        }
        if (named.includes(place))
          recordFault("one joint twice, so both weights add up");
        named.push(place);
        moving.add(node);
        sum += weight;
        tolerance += step;
      }
    if (named.length === 0) {
      if (!skipped) recordFault("no skin weight and stays");
      continue;
    }
    // A sum that misses because an influence was left out is told already.
    const miss: number = Math.abs(sum - 1);
    if (!skipped && miss > tolerance && miss > farthest) {
      farthest = miss;
      sumFinding = {
        path: `${path} vertex ${vertex}`,
        reason: `The skin weights sum to ${sum}, not 1.`,
      };
    }
  }
  if (sumFinding !== null) findings.push(sumFinding);
  for (const [kind, { vertex, count }] of faults)
    findings.push({
      path: `${path} vertex ${vertex}`,
      reason: `${count === 1 ? "The vertex has" : `${count} vertices have, this one first,`} ${kind}.`,
    });
  return moving;
}
