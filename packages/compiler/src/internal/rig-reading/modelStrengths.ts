import type {
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigStrength,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/**
 * Give each joint what the contact of its id says that drives it.
 *
 * A contact moves by one travel, so its strength is that of the only coordinate of its joint.
 * One whose joint is absent, or has several coordinates or none, is named, because its number
 * would else be lost.
 */
export function modelStrengths(
  source: Pick<IModelSource, "affordances">,
  joints: readonly IAutoMovieRigJoint[],
  report: IRigFinding[],
): readonly IAutoMovieRigJoint[] {
  const strengths: Map<string, IAutoMovieRigStrength> = new Map(
    source.affordances.flatMap(
      (
        { id, strength },
      ): readonly (readonly [string, IAutoMovieRigStrength])[] =>
        strength === undefined ? [] : [[id, strength]],
    ),
  );
  const driven: readonly IAutoMovieRigJoint[] = joints.map(
    (joint): IAutoMovieRigJoint => {
      const strength: IAutoMovieRigStrength | undefined = strengths.get(
        joint.id,
      );
      if (
        strength === undefined || joint.motion.type !== "axes" || joint.motion.axes.length !== 1
      )
        return joint;
      strengths.delete(joint.id);
      return {
        ...joint,
        motion: {
          ...joint.motion,
          axes: joint.motion.axes.map(
            (axis): IAutoMovieRigAxis => ({ ...axis, strength }),
          ),
        },
      };
    },
  );
  if (strengths.size > 0)
    report.push(rigFinding({
      kind: "unsupported",
      severity: "warning",
      segments: [],
      value: [...strengths.keys()].join(", "),
      expected: "A strength at a contact whose joint has one coordinate",
      reason: "These contacts state what drives them, and none of them moves a single coordinate. Their strength is left out.",
      fix: "State the travel of the contact, or name the coordinate by `{ of, axis }` in `entity.rig.coordinates`.",
    }));
  return driven;
}
