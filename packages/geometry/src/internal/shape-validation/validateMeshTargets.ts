import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { validateBufferLength } from "./validateBufferLength";
import { validateTupleBuffer } from "./validateTupleBuffer";

/**
 * Require each morph target to carry a unique name, one delta triple per
 * vertex for positions and for non-null normals, or, when sparse, strictly
 * increasing in-range integer indices with one triple per index (a glTF sparse
 * accessor).
 *
 * What gives a target its weight is the rig's to state, so `validateSkinRig` checks it.
 *
 * T targets over V vertices cost O(T V) with one name set per call.
 *
 * Only collector rows remain; buffers stay borrowed.
 */
export function validateMeshTargets(
  targets: IAutoMovieMeshMorphTarget[],
  vertexCount: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const names: Set<string> = new Set<string>();
  targets.forEach((target: IAutoMovieMeshMorphTarget, i: number): void => {
    const tp: string = `${path}[${i}]`;
    if (names.has(target.name))
      collector.push(
        "type",
        `${tp}.name`,
        `morph target name "${target.name}" is duplicated`,
        target.name,
      );
    names.add(target.name);
    const indices: readonly number[] | Uint32Array | null =
      target.indices ?? null;
    if (indices !== null)
      indices.forEach((index: number, k: number): void => {
        if (!Number.isInteger(index) || index < 0 || index >= vertexCount)
          collector.push(
            "range",
            `${tp}.indices[${k}]`,
            `sparse morph index must be an integer vertex reference in [0, ${vertexCount - 1}], but was ${index}`,
            index,
          );
        else if (k > 0 && index <= indices[k - 1]!)
          collector.push(
            "range",
            `${tp}.indices[${k}]`,
            `sparse morph indices must strictly increase, but ${index} follows ${indices[k - 1]}`,
            index,
          );
      });
    const triples: number = indices === null ? vertexCount : indices.length;
    const per: string =
      indices === null ? "per position vertex" : "per sparse index";
    validateTupleBuffer(target.positions, 3, `${tp}.positions`, collector);
    validateBufferLength(
      target.positions,
      triples * 3,
      `${tp}.positions`,
      `morph target positions must contain one delta triple ${per}`,
      collector,
    );
    if (target.normals !== null) {
      validateTupleBuffer(target.normals, 3, `${tp}.normals`, collector);
      validateBufferLength(
        target.normals,
        triples * 3,
        `${tp}.normals`,
        `morph target normals must contain one delta triple ${per}`,
        collector,
      );
    }
  });
}
