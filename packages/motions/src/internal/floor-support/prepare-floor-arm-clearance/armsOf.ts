import type { IAutoMoviePose } from "@automovie/interface";

import { ZERO_TUPLE } from "../../reference-frames/ZERO_TUPLE";
import { ARM_JOINTS } from "./ARM_JOINTS";
import type { ArmJointAddress } from "./ArmJointAddress";
import type { IArms } from "./IArms";

/**
 * Both arms' clinical angles as a resolved pose displays them, in one pass over
 * its joints.
 */
export function armsOf(pose: IAutoMoviePose): IArms {
  const arms: IArms = {
    left: { upper: ZERO_TUPLE, lower: ZERO_TUPLE, hand: ZERO_TUPLE },
    right: { upper: ZERO_TUPLE, lower: ZERO_TUPLE, hand: ZERO_TUPLE },
  };
  // A pose lists one joint of each name, so the order of the walk decides
  // nothing; from the last joint back, of two of a name the first would hold.
  for (let place: number = pose.joints.length - 1; place >= 0; --place) {
    const joint: IAutoMoviePose["joints"][number] = pose.joints[place]!;
    const address: ArmJointAddress | undefined = ARM_JOINTS[joint.bone];
    if (address === undefined) continue;
    const [side, part] = address;
    arms[side][part] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  }
  return arms;
}
