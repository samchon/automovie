import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IDriveInput } from "../human-drive/IDriveInput";
import type { IDriveModel } from "../human-drive/IDriveModel";
import { motionFailure } from "../motion/motionFailure";

interface IToolDrive {
  readonly articulation: string;
  readonly input: IDriveInput;
}

/** Bind a held tool's angular turn to the fastener joint carried by the target contact. */
export function bindToolDrive(
  model: Pick<IDriveModel, "affordances" | "joints">,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "gripDriveTool" }>["props"],
  path: IDriveInput["path"],
): IAutoMovieResult<IToolDrive, IAutoMovieCompilerFinding, null> {
  const { target, time, holdEnd, end, angle, clearance } = props;
  if (Math.abs(angle) < Infinity) {
    // Finite turn angle.
  } else return motionFailure("motion.drive", "range", angle, "a finite turn in degrees",
    "The fastener turn angle is not finite.", [...path, "angle"]);
  if (clearance >= 0 && clearance < Infinity) {
    // Nonnegative clearance.
  } else return motionFailure("motion.drive", "range", clearance, "a nonnegative finite clearance in metres",
    "The tool approach clearance is invalid.", [...path, "clearance"]);
  const site = model.affordances.find((item) => item.id === target.site);
  if (!site) return motionFailure("motion.drive", "affordance", target.site, "a measured contact site",
    "The driven prop has no such site.", [...path, "target", "site"]);
  const joint = model.joints.find((item) => item.id === site.rides);
  if (!joint || (joint.kind !== "crank" && joint.kind !== "hinge") ||
      joint.axes.length !== 1 || joint.axes[0]!.unit !== "deg")
    return motionFailure("motion.drive", "affordance", target.site, "a contact carried by a single-axis angular joint",
      "The contact site does not ride a single angular hinge or crank axis.", [...path, "target", "site"]);
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const close = times.get(time);
  const to = times.get(holdEnd);
  const back = times.get(end);
  if (close !== undefined && to !== undefined && back !== undefined &&
      row.entry < close && close < to && to < back) {
    // Ordered engage, turn and return instants.
  } else return motionFailure("motion.drive", "timing", row.action, "ordered engage, turn and return instants",
    "The tool must engage before turning and finish before returning.", path);
  return { success: true, value: {
    articulation: joint.id,
    input: { row, path, minimumJerk: true, keys: [{ time, travel: 0 }, { time: holdEnd, travel: angle }] },
  } };
}
