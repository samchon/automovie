import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { IXpbdLoopMotorRow } from "./IXpbdLoopMotorRow";
import { prepareXpbdJointAnchorArm } from "./prepareXpbdJointAnchorArm";
import type { prepareXpbdLoopMotorClamp } from "./prepareXpbdLoopMotorClamp";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import type { IXpbdLoopMotorsImpulse } from "./IXpbdLoopMotorsImpulse";
import type { IXpbdLoopMotorsPair } from "./IXpbdLoopMotorsPair";
import { impulsesXpbdLoopMotors } from "./impulsesXpbdLoopMotors";
import { measureXpbdLoopMotors } from "./measureXpbdLoopMotors";
import { prepareSolveBlock } from "./prepareSolveBlock";
import { applyXpbdAngularVelocityPair } from "../xpbd-dynamics/applyXpbdAngularVelocityPair";
import { applyXpbdVelocityPair } from "../xpbd-dynamics/applyXpbdVelocityPair";

/**
 * Prepare the motors of a joint outside the forest, solved with its own
 * attachment's velocity rows.
 */
export function prepareXpbdLoopMotors(
  joint: AutoMovieEngineXpbdJoint,
): (h: number, clamp: ReturnType<typeof prepareXpbdLoopMotorClamp>) => void {
  const { parent, child, motors } = joint;
  const parentRotation: IAutoMovieQuaternion = joint.parentFrame().rotation;
  const armOfParent: () => IAutoMovieVector3 = prepareXpbdJointAnchorArm(
    parent,
    joint.parentFrame().position,
  );
  const armOfChild: () => IAutoMovieVector3 = prepareXpbdJointAnchorArm(
    child,
    joint.childFrame().position,
  );
  return (h, clamp): void => {
    if (!parent.dynamic && !child.dynamic) return;
    const base: IAutoMovieQuaternion = multiplyQuaternion(
      parent.orientation,
      parentRotation,
    );
    const rows: IXpbdLoopMotorRow[] = [];
    for (const [index, motor] of motors.entries())
      if (
        motor !== undefined &&
        motor.damping > 0 &&
        motor.maximumTorque > 0
      )
        rows.push({
          axis: rotateVectorQuaternion(
            base,
            joint.axes[index]!.unit,
          ),
          motor,
        });
    if (rows.length === 0) return;
    const pair: IXpbdLoopMotorsPair = {
      parent,
      child,
      armP: armOfParent(),
      armC: armOfChild(),
    };

    // Present relative velocities: the anchors', then each motor axis's.
    const present: number[] = measureXpbdLoopMotors(pair, rows);
    const solve: (held: readonly (number | null)[]) => number[] | null =
      prepareSolveBlock(pair, rows, present, h);
    // Each round holds at least one more motor at its cap, so at most
    // one round per motor follows the first.
    let held: (number | null)[] = rows.map((): null => null);
    let solution: number[] | null = solve(held);
    while (solution !== null) {
      const next: (number | null)[] = clamp(rows, held, solution);
      if (
        next.every(
          (impulse: number | null, index: number): boolean =>
            (impulse === null) === (held[index] === null),
        )
      )
        break;
      held = next;
      solution = solve(held);
    }
    if (solution === null) return;
    const impulse: IXpbdLoopMotorsImpulse = impulsesXpbdLoopMotors(rows, solution);
    applyXpbdVelocityPair(
      child,
      parent,
      impulse.point,
      pair.armC,
      pair.armP,
    );
    applyXpbdAngularVelocityPair(child, parent, impulse.angular);
  };
}
