import type {
  IAutoMovieHumanError,
  IAutoMovieHumanJointRange,
} from "@automovie/interface";

import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { HumanParameterForm } from "./HumanParameterForm";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanParameterError } from "./humanParameterError";

/**
 * Copy the ranges that are stated of a person's joints, and tell each row that no joint can take.
 *
 * @param input Authored rows.
 * @param path Path of the rows in the author's record.
 * @param errors Takes one error a fault.
 */
export function readHumanJointRanges(
  input: unknown,
  path: string,
  errors: IAutoMovieHumanError[],
): unknown {
  const before: number = errors.length;
  const rows: unknown = copyHumanParameterForm(input, FORM, path, errors);
  if (errors.length > before) return undefined;
  const seen: Set<string> = new Set();
  (rows as readonly IAutoMovieHumanJointRange[]).forEach((row, index): void => {
    const { joint } = row;
    const place: string = `${path}[${index}]`;
    const usual: IHumanJointLimits | undefined = JOINTS.has(joint) ? HUMAN_JOINT_LIMITS[joint] : undefined;
    if (usual === undefined) {
      tell(`${place}.joint`, "a joint that moves, other than the eyes and the jaw",
        `No range can be stated for ${joint}.`);
      return;
    }
    if (seen.has(joint))
      tell(`${place}.joint`, "one row for each joint", `An earlier row already states ${joint}.`);
    seen.add(joint);
    for (const axis of ["flexion", "abduction", "twist"] as const) {
      const range: IAutoMovieHumanJointRange.IAngle | undefined = row[axis];
      if (range === undefined) continue;
      if (usual[axis] === null)
        tell(`${place}.${axis}`, "an axis about which the joint turns", `${joint} has no ${axis}.`);
      if (!(range.min >= -180 && range.min <= 0))
        tell(`${place}.${axis}.min`, "an angle from -180 to 0 degrees",
          "The range must hold the joint of the upright body.", range.min);
      if (!(range.max >= 0 && range.max <= 180))
        tell(`${place}.${axis}.max`, "an angle from 0 to 180 degrees",
          "The range must hold the joint of the upright body.", range.max);
    }
  });
  return rows;

  function tell(
    at: string,
    expected: string,
    reason: string,
    value?: number,
  ): void {
    errors.push(humanParameterError("constraint", at, expected, reason, value));
  }
}

const ANGLE: HumanParameterForm = {
  optional: { fields: { min: "number", max: "number" } },
};

const FORM: HumanParameterForm = {
  list: {
    fields: { joint: "string", flexion: ANGLE, abduction: ANGLE, twist: ANGLE },
  },
};

/** Joints of the table that a person of this program has, without those that have measures of their own. */
const JOINTS: ReadonlySet<string> = new Set(
  Object.keys(HUMAN_JOINT_LIMITS).filter((joint) =>
    !["upperChest", "jaw", "leftEye", "rightEye"].includes(joint)),
);
