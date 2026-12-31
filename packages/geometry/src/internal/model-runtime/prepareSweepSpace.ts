import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import { SEPARATION_SHARE } from "../shape-separation/SEPARATION_SHARE";
import type { IModelRecord } from "./IModelRecord";
import { poseModel } from "./poseModel";
import { prepareModelCores } from "./prepareModelCores";

/**
 * Keep a small stroke separate from a common world translation. Only the
 * roots and the rest geometry are world positions. Child frames and local
 * vertices keep their supplied coordinates. A form or line may introduce
 * additional world positions, so leave those models in their original frame.
 */
export function prepareSweepSpace(record: IModelRecord) {
  if (record.forms?.length || record.model.spans.length) return null;
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const joint of record.joints) {
    if (joint.parent !== null) continue;
    const at = joint.rest.translation;
    for (const key of ["x", "y", "z"] as const)
      if (Math.abs(at[key]) > Math.abs(origin[key])) origin[key] = at[key];
  }
  // Prepare the extra frame only where rounding a metre of motion at the
  // supplied origin can exceed the separation search's relative resolution.
  if (Math.max(Math.abs(origin.x), Math.abs(origin.y), Math.abs(origin.z)) *
    Number.EPSILON < SEPARATION_SHARE) return null;
  let exact = true;
  const position = (point: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: difference(point.x, origin.x),
    y: difference(point.y, origin.y),
    z: difference(point.z, origin.z),
  });
  const shift = (frame: IAutoMovieTransform): IAutoMovieTransform =>
    ({ ...frame, translation: position(frame.translation) });
  const move = (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape =>
    ({ ...shape, transform: { ...shape.transform, position: position(shape.transform.position) } });
  const joints = record.joints.map((joint) => joint.parent === null
    ? { ...joint, rest: shift(joint.rest) } : joint);
  const parts = record.model.parts.map((part) =>
    ({ ...part, transform: shift(part.transform ?? identity()) }));
  const solids = Object.fromEntries(Object.entries(record.solids).map(([id, shapes]) => [id, shapes.map(move)]));
  if (!exact) return null;
  // Inherit the remaining publication without reading deferred mass or
  // material data. Only the spatial fields differ in this reader.
  const model: IModelRecord["model"] = Object.create(record.model, { parts: { value: parts } });
  const local: IModelRecord = Object.create(record, {
    model: { value: model }, joints: { value: joints }, solids: { value: solids },
  });
  return {
    record: local,
    pose: poseModel(local),
    cores: prepareModelCores(local),
    obstacle(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape | undefined {
      exact = true;
      const result = move(shape);
      return exact ? result : undefined;
    },
  };

  // FastTwoSum detects a discarded low component even if adding the
  // origin back would round to the original position.
  function difference(a: number, b: number): number {
    const value = a - b;
    if ((Math.abs(a) >= Math.abs(b) ? (a - value) - b : (-b - value) + a) !== 0)
      exact = false;
    return value;
  }
}
