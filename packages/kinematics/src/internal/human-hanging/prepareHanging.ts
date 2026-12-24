import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IAerialInput } from "../human-aerial/IAerialInput";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { enteredGrips } from "./enteredGrips";

export function prepareHanging(
  { row }: IHumanAction,
  { props }: Extract<IHumanAction.Part, { type: "support" }>,
  rig: IRig,
  root: Frame,
  joints: readonly IAutoMovieJointPose[],
  contacts: readonly Reader.IContact[],
  station?: IAerialInput["station"],
): Result<ISupportTrack, Finding, null> {
  const { start, end } = row.interval;
  const times: Map<string, number> = new Map(
    row.instants.map((i) => [i.name, i.filmSecond]),
  );
  const finish: number | undefined = times.get("end");
  if (
    finish === undefined ||
    !(start < finish &&
    start <= end &&
    end <= finish &&
    finish - start <= Number.MAX_VALUE)
  )
    return motionFailure("motion.hanging", "timing", row.action, "a positive hold or its played prefix",
      "The hold must cover the played interval.");
  if (props.stances || props.keys?.length || props.selfContacts?.length || props.flights?.length ||
      props.balance !== "free" || (props.ends &&
        props.ends !== "hanging") || props.contacts.length !== 2 ||
      props.contacts.some((c) => c.kind !== "grip" || c.effector.type !== "hand" ||
        (c.effector.surface !== undefined && c.effector.surface !== "grip") ||
        c.load || c.friction !== undefined || c.strideFor !== undefined || c.lift !== undefined ||
        (c.start !== undefined && times.get(c.start) !== start) ||
        (c.end !== undefined && times.get(c.end) !== finish)))
    return motionFailure("motion.hanging", "service", row.action, "an uninterrupted two-hand hold",
      "Changing grips, posture or support loads needs a separate fit.", ["props"]);
  const held = enteredGrips(
    row,
    rig,
    root,
    joints,
    contacts,
    end,
    station,
    props.contacts,
  );
  if (!held.success) return held;
  const pose: ITravelPose = {
    root,
    joints,
    limbs: {},
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
  };
  return { success: true, value: {
    contacts: held.value.contacts, footfalls: [], knots: start === end ? [start] : [start, end],
    at: () => pose,
    footSpeed: (bone, radius, a, b) => start <= a && a < b && b <= end && radius >= 0 &&
      radius <= Number.MAX_VALUE && rig.parents.has(bone) && (bone === "leftFoot" || bone === "rightFoot" ||
        bone === "leftToes" || bone === "rightToes") ? 0 : null,
  } };
}
