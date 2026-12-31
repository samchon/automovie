import { weldDistance } from "../mesh-topology/weldDistance";
import { rotateVector } from "../rotation/quaternion";
import { planeHeight } from "../surface-ground/planeHeight";
import type { IEnvironmentState } from "./IEnvironmentState";

/** Project a layer plane to a world height graph when its normal permits it. */
export function worldDeckPatch(patch: IEnvironmentState.IPatch): IEnvironmentState.IPatch {
  const { rule, layerFrame, support, ...rest } = patch;
  if (!layerFrame || rule.kind !== "plane" || !support.boundary.length) return patch;
  const normal = rotateVector(layerFrame.rotation, { x: -rule.slopeX, y: 1, z: -rule.slopeZ });
  if (Math.abs(normal.y) <= weldDistance(Math.max(Math.abs(normal.x), Math.abs(normal.z)))) return patch;
  const slopeX = -normal.x / normal.y;
  const slopeZ = -normal.z / normal.y;
  const p = support.boundary[0]!;
  return {
    ...rest, support,
    rule: { kind: "plane", originHeight: planeHeight(p.y, -slopeX, -slopeZ, p.x, p.z), slopeX, slopeZ },
    ...(patch.depth === undefined ? {} : { depth: patch.depth / Math.abs(normal.y) }),
  };
}
