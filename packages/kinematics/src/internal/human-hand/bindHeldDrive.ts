import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IDriveInput } from "../human-drive/IDriveInput";
import type { IDriveModel } from "../human-drive/IDriveModel";
import { motionFailure } from "../motion/motionFailure";

/** The return key is relative to entry, including any earlier drive of this joint. */
export function bindHeldDrive(
  model: Pick<IDriveModel, "affordances" | "joints">,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "handDriveHeld" }>["props"],
  path: IDriveInput["path"],
): IAutoMovieResult<{ articulation: string; input: IDriveInput }, IAutoMovieCompilerFinding, null> {
  const { by, start, time, holdEnd, end } = props;
  const contact = model.affordances.find((item) => item.id === by.site);
  const joint = model.joints.find((item) => item.id === contact?.rides);
  const forwardStop = joint?.axes[0]?.range?.[1];
  if (!joint || (joint.kind !== "hinge" && joint.kind !== "slider") ||
      joint.axes.length !== 1 || forwardStop === undefined || Math.abs(forwardStop) === Infinity)
    return motionFailure("motion.drive", "affordance", by.site, "a pad on a bounded hinge or slider",
      "The contact needs a joint with a finite forward stop.", [...path, "by", "site"]);
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const a = times.get(start), b = times.get(time), c = times.get(holdEnd), d = times.get(end);
  if (a !== undefined && b !== undefined && c !== undefined && d !== undefined &&
      a < b && b <= c && c < d) {
    // Ordered drive, hold and return instants.
  } else return motionFailure("motion.drive", "timing", row.action, "a positive drive and return around a hold",
    "The finger cannot drive the joint at these instants.", path);
  return { success: true, value: { articulation: joint.id, input: {
    row, path, minimumJerk: true, keys: [
      { time: start, travel: 0 }, { time, travel: "forwardStop" },
      ...(b === c ? [] : [{ time: holdEnd, travel: "forwardStop" as const }]),
      { time: end, travel: 0 },
    ],
  } } };
}
