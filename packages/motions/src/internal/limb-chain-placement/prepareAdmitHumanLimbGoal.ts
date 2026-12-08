import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit a limb goal into a fit only when its required point and bend are given
 * and every number it places the limb by is finite: its point, bend, rotation
 * and contact. A NaN or an infinity reaching the solver turns no rotation the
 * frame reads, and the engine's rotation recovery recurses on it without end,
 * so the goal is refused at the fit's door with the limb and the field named.
 * A goal attached to a bone (`on`) is read in that bone's frame and checked
 * the same way. An exact goal's reach is admitted by `prepareAdmitHumanLimbReach`.
 * Parameter limb: The limb.
 * Returns: The admission of a goal, which it gives back unchanged.
 * A `parameter` refusal on `<limb>.<field>` (`rightArm.point`) whose value is
 * the field.
 */
export function prepareAdmitHumanLimbGoal(
  limb: AutoMovieHumanLimb,
): (goal: IAutoMovieHumanLimbGoal) => IAutoMovieHumanLimbGoal {
  function missing(field: string): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${limb}.${field}`,
      value: undefined,
      feasible: null,
      reason: `the ${limb}'s goal has no ${field}`,
      fix: `give the goal its ${field}, world metres`,
    });
  }
  function malformed(
    field: string,
    value: object,
    text: string,
  ): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${limb}.${field}`,
      value,
      feasible: null,
      reason: `the ${limb}'s goal ${field} (${text}) is not a finite number in every coordinate`,
      fix: "give the goal finite world coordinates",
    });
  }
  function vector(field: string, v: IAutoMovieVector3): void {
    if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z))
      return;
    throw malformed(
      field,
      v,
      `x ${String(v.x)}, y ${String(v.y)}, z ${String(v.z)}`,
    );
  }
  function quaternion(field: string, q: IAutoMovieQuaternion): void {
    if (
      Number.isFinite(q.x) &&
      Number.isFinite(q.y) &&
      Number.isFinite(q.z) &&
      Number.isFinite(q.w)
    )
      return;
    throw malformed(
      field,
      q,
      `x ${String(q.x)}, y ${String(q.y)}, z ${String(q.z)}, w ${String(q.w)}`,
    );
  }
  return (goal: IAutoMovieHumanLimbGoal): IAutoMovieHumanLimbGoal => {
    // `point` and `bend` are required: an untyped caller may still omit them.
    if (goal.point === undefined) throw missing("point");
    vector("point", goal.point);
    if (goal.bend === undefined) throw missing("bend");
    vector("bend", goal.bend);
    if (goal.rotation !== undefined) quaternion("rotation", goal.rotation);
    if (goal.contact !== undefined) vector("contact", goal.contact);
    return goal;
  };
}
