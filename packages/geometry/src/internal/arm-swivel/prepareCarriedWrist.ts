import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import { ROM_TOLERANCE } from "../joint-rom/ROM_TOLERANCE";
import { prepareFlexedRange } from "../joint-rom/prepareFlexedRange";
import { prepareToRigAngle } from "../joint-rom/prepareToRigAngle";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import { prepareDecomposeJointRotationOnBasis } from "../kinematics/joint-rotation/prepareDecomposeJointRotationOnBasis";
import { prepareSwivelJointReading } from "../kinematics/swivel-readings/prepareSwivelJointReading";
import { shortestDegrees } from "../scalar-arithmetic/scalarArithmetic/shortestDegrees";
import type { IArmSwivelJoint } from "./IArmSwivelJoint";
import type { IJointSwivelBreaks } from "./IJointSwivelBreaks";
import type { ISweptJoint } from "./ISweptJoint";
import { prepareJointLimits } from "./prepareJointLimits";
import { readAxisSwivelBreaks } from "./readAxisSwivelBreaks";
import { readBoxSwivelBreaks } from "./readBoxSwivelBreaks";
import { readTurningSwivels } from "./readTurningSwivels";

/**
 * Prepare a forearm that takes over the wrist's coaxial twist, and the wrist
 * left with its flexion and abduction.
 *
 * The wrist's three angles are read from the hand's rotation in the forearm.
 * The forearm's twist is its own plus `carry` times the wrist's, wrapped to a
 * half turn either way, so it can also jump where it passes the half turn.
 */
export function prepareCarriedWrist(
  lower: IArmSwivelJoint,
  hand: IArmSwivelJoint,
  carry: 1 | -1,
): (
  elbow: IAutoMovieResolvedJointAngles,
  rotation: (swivel: number) => IAutoMovieQuaternion,
) => ISweptJoint[] {
  const forearm = prepareJointLimits(lower);
  const wrist = prepareJointLimits(hand);
  const basis = normalizeClinicalJointAxes(hand.axes, "arm swivel axes");
  const reading = prepareSwivelJointReading(basis);
  const split = prepareDecomposeJointRotationOnBasis(basis, hand.frame);
  const toRig = prepareToRigAngle(hand.frame?.twist);
  const twistRange =
    lower.constraint === null
      ? null
      : prepareFlexedRange(lower.constraint, "twist");
  const unread: IJointSwivelBreaks = {
    breaks: [{ from: 0, to: 360, bound: null }],
    turning: () => [],
  };
  return (elbow, rotation): ISweptJoint[] => {
    const read = reading(rotation);
    const swept: ISweptJoint[] = [];
    const own: number = elbow.twist ?? 0;
    if (twistRange !== null) {
      const { min, max } = twistRange(elbow.flexion) ?? { min: 0, max: 0 };
      const breaks =
        forearm.range === undefined
          ? {
              breaks: readAxisSwivelBreaks(
                read.twist,
                [min - ROM_TOLERANCE, max + ROM_TOLERANCE, 180].map(
                  (twist) => toRig(carry * (twist - own))!,
                ),
              ),
              turning: () => readTurningSwivels(read.twist),
            }
          : unread;
      swept.push({
        bone: lower.bone,
        ...breaks,
        read: (swivel) =>
          forearm
            .exceeded({
              flexion: elbow.flexion,
              abduction: elbow.abduction,
              twist: shortestDegrees(
                own + carry * (split(rotation(swivel)).twist ?? 0),
              ),
            })
            .filter((limit) => limit.axis === "twist"),
      });
    }
    if (hand.constraint !== null)
      swept.push({
        bone: hand.bone,
        ...(wrist.range === undefined
          ? readBoxSwivelBreaks(hand.constraint, hand.frame, read, [
              "flexion",
              "abduction",
            ])
          : unread),
        read: (swivel) =>
          wrist.exceeded({ ...split(rotation(swivel)), twist: 0 }),
      });
    return swept;
  };
}
