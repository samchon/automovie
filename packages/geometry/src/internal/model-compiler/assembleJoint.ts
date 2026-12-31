import type { IAutoMovieModelProducts } from "@automovie/interface";

import { suppliedJoint } from "../model-runtime/suppliedJoint";
import type { ILinkNode } from "./ILinkNode";

/** Local guides keep homes separately. The published joint carries its parts and nonzero home. */
export function assembleJoint(
  id: string, root: string, node: ILinkNode, parts?: readonly string[],
): IAutoMovieModelProducts.IJoint {
  const joint = node.joint!;
  const parent = node.parent === root ? null : node.parent;
  const rest = node.restInParent;
  if (joint.kind === "ball" && joint.motion) {
    const { kind, axes } = suppliedJoint(joint.motion, () => {});
    return { id, kind, parent, rest, parts: parts ?? [], axes, motion: joint.motion };
  }
  return {
    id, kind: joint.kind === "slide" ? "slider" : "hinge", parent, rest, parts: parts ?? [],
    axes: [{
      channel: "travel",
      direction: { x: 0, y: 1, z: 0 },
      unit: joint.unit,
      range: joint.range,
      ...(parts && joint.home !== 0 && { home: joint.home }),
    }],
  };
}
