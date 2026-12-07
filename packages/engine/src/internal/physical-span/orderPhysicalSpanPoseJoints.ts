import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type { IPhysicalSpanPoseOrderedJoint } from "./IPhysicalSpanPoseOrderedJoint";
import { preparePhysicalSwingReferenceCompute } from "./preparePhysicalSwingReferenceCompute";

/** Order a profile's joints, each after the one that carries its parent. */
export function orderPhysicalSpanPoseJoints(
  joints: readonly IAutoMoviePhysicalJoint[],
): readonly IPhysicalSpanPoseOrderedJoint[] {
  const children: readonly string[] = joints.map(
    (joint: IAutoMoviePhysicalJoint): string => joint.child,
  );
  const placed = joints.map((joint) => ({
    joint,
    carrier: children.indexOf(joint.parent),
    child: children.indexOf(joint.child),
  }));
  const ordered: IPhysicalSpanPoseOrderedJoint[] = [];

  // The place each joint was given, by its own index.
  const places: number[] = joints.map((): number => -1);
  for (let pass: number = 0; pass < joints.length; ++pass)
    for (const [index, { joint, carrier, child }] of placed.entries()) {
      const listed: boolean = places[child]! >= 0;
      if (listed || (carrier >= 0 && places[carrier]! < 0)) continue;
      places[index] = ordered.length;
      ordered.push({
        joint,
        parent: carrier < 0 ? -1 : places[carrier]!,
        compose: preparePhysicalSwingReferenceCompute([joint]),
      });
    }
  return ordered;
}
