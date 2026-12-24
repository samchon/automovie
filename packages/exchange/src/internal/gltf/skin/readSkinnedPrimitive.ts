import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { readAccessor } from "../accessor/readAccessor";
import { object } from "../properties/object";
import { optionalObject } from "../properties/optionalObject";
import type { IReadSkinnedPrimitiveProps } from "./IReadSkinnedPrimitiveProps";
import type { ISkinInfluences } from "./ISkinInfluences";
import type { ISkinSet } from "./ISkinSet";
import { admitSkinSets } from "./admitSkinSets";

/**
 * Checks every vertex of a skinned primitive and returns the skin's joints, by
 * their place in it, that move one.
 *
 * All influence sets count. A negative weight, a place past the skin and a vertex
 * without a weight are refused. A sum that storage does not explain gives one
 * finding, at the vertex that misses most. A vertex that names one joint twice
 * gives another.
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
    const { bufferView, count, sparse }: Record<string, unknown> = record(index);
    if (bufferView !== undefined) return count as number;
    return sparse === undefined
      ? 0
      : (object(sparse, `accessors[${index}].sparse`).count as number);
  }
  const moving: Set<number> = new Set<number>();
  if (
    optionalObject(primitive.extensions, `${path}.extensions`)
      .KHR_draco_mesh_compression !== undefined &&
    sets.some(
      ({ joints, weights }: ISkinSet): boolean =>
        stored(joints) === 0 || stored(weights) === 0,
    )
  ) {
    findings.push({
      path,
      reason:
        "KHR_draco_mesh_compression holds the influences, so no weight was read.",
    });
    return moving;
  }
  const vertices: number = record(attributes.POSITION as number).count as number;
  // Checked before the arrays are allocated, whose size the bytes then bound.
  if (
    sets.reduce(
      (sum: number, { weights }: ISkinSet): number => sum + stored(weights),
      0,
    ) < vertices
  )
    throw new Error(`${path} has vertices without a skin weight.`);
  const influences: ISkinInfluences[] = sets.map(
    ({ joints, weights, step }: ISkinSet): ISkinInfluences => ({
      joints: readAccessor(source, joints),
      weights: readAccessor(source, weights),
      step,
    }),
  );
  const named: number[] = [];
  let repeated: number | null = null;
  let farthest: number = 0;
  let sumFinding: IAutoMovieGltfInspection.IFinding | null = null;
  for (let vertex: number = 0; vertex < vertices; ++vertex) {
    let sum: number = 0;
    let tolerance: number = 0;
    named.length = 0;
    for (const { joints, weights, step } of influences)
      for (let at: number = vertex * 4; at < vertex * 4 + 4; ++at) {
        const weight: number = weights[at]!;
        if (weight === 0) continue;
        if (weight < 0)
          throw new Error(
            `${path} vertex ${vertex} has the negative skin weight ${weight}.`,
          );
        const joint: number = joints[at]!;
        if (joint >= props.joints)
          throw new Error(
            `${path} vertex ${vertex} names joint ${joint} of a skin with ${props.joints}.`,
          );
        if (named.includes(joint)) repeated ??= vertex;
        named.push(joint);
        moving.add(joint);
        sum += weight;
        tolerance += step;
      }
    if (named.length === 0)
      throw new Error(`${path} vertex ${vertex} has no skin weight.`);
    const miss: number = Math.abs(sum - 1);
    if (miss > tolerance && miss > farthest) {
      farthest = miss;
      sumFinding = {
        path: `${path} vertex ${vertex}`,
        reason: `The skin weights sum to ${sum}, not 1.`,
      };
    }
  }
  if (sumFinding !== null) findings.push(sumFinding);
  if (repeated !== null)
    findings.push({
      path: `${path} vertex ${repeated}`,
      reason: "The vertex names one joint twice, so both weights add up.",
    });
  return moving;
}
