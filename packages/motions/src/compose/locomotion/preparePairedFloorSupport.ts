import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmMirror } from "../../posture/internal/HumanArmMirror";
import { HUMAN_BODY_FIT_TOLERANCE } from "../../posture/internal/HUMAN_BODY_FIT_TOLERANCE";
import type { IHumanBodyFitMeritMerit } from "../../posture/internal/IHumanBodyFitMeritMerit";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { humanFitVariablesVector } from "../../posture/internal/humanFitVariablesVector";
import { HUMAN_FIT_VARIABLES_BODY } from "../../posture/internal/HUMAN_FIT_VARIABLES_BODY";
import { humanBodyFitFit } from "../../posture/internal/HumanBodyFit";

/*
 * Solve one side of a bilaterally specified hands-on-surface, feet-on-floor
 * stance and reflect the clinical joint configuration across its sagittal
 * plane. Both actual sides must pass the original full-body evaluation.
 */
export function preparePairedFloorSupport(
  body: IAutoMovieMotionHumanBody,
  preferred: IAutoMovieMotionHumanPosture,
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  bearing: readonly RegExp[],
  merit: IHumanBodyFitMeritMerit,
): Candidate {
  const feet: IAutoMovieMotionHumanSupport.IContact[] = contacts.filter(
    (c: IAutoMovieMotionHumanSupport.IContact): boolean =>
      c.part.endsWith("Foot"),
  );
  const hands: IAutoMovieMotionHumanSupport.IContact[] = contacts.filter(
    (c: IAutoMovieMotionHumanSupport.IContact): boolean =>
      c.part.endsWith("Hand"),
  );
  if (
    feet.length !== 2 ||
    hands.length !== 2 ||
    contacts.length !== feet.length + hands.length ||
    feet[0]!.part === feet[1]!.part ||
    hands[0]!.part === hands[1]!.part ||
    feet.some(
      (c: IAutoMovieMotionHumanSupport.IContact): boolean =>
        c.target !== undefined,
    ) ||
    hands.some(
      (c: IAutoMovieMotionHumanSupport.IContact): boolean => c.target !== "on",
    ) ||
    hands[0]!.kind !== hands[1]!.kind ||
    feet[0]!.kind !== feet[1]!.kind
  )
    return undefined;
  const forward: IAutoMovieVector3 = humanFrameForward(preferred.yaw);
  const across: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
  const mid: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    targets[contacts.indexOf(hands[0]!)]!.goal,
    targets[contacts.indexOf(hands[1]!)]!.goal,
    0.5,
  );
  const left: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = targets.filter(
    (t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
      t.bone.startsWith("left"),
  );
  const right: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = targets.filter(
    (t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
      t.bone.startsWith("right"),
  );
  if (
    left.length !== right.length ||
    left.length + right.length !== targets.length
  )
    return undefined;
  for (const l of left) {
    const r: IAutoMovieMotionHumanBodyFitTypes.ITarget | undefined = right.find(
      (t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
        t.bone === HumanArmMirror.opposite(l.bone) &&
        t.axes?.join() === l.axes?.join(),
    );
    if (
      r === undefined ||
      l.on !== undefined ||
      r.on !== undefined ||
      l.bound !== undefined ||
      r.bound !== undefined ||
      l.normal?.world.y !== r.normal?.world.y ||
      (l.normal !== undefined &&
        (l.normal.world.x !== 0 || l.normal.world.z !== 0)) ||
      (r.normal !== undefined &&
        (r.normal.world.x !== 0 || r.normal.world.z !== 0))
    )
      return undefined;
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      l.goal,
      mid,
    );
    const mirrored: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      l.goal,
      across,
      -2 * AutoMovieEngineVector3.dot(offset, across),
    );
    if (
      AutoMovieEngineVector3.distance(mirrored, r.goal) >
      HUMAN_BODY_FIT_TOLERANCE
    )
      return undefined;
  }
  const variables: IAutoMovieMotionHumanJacobian.IVariable[] =
    HUMAN_FIT_VARIABLES_BODY.filter(
      (v: IAutoMovieMotionHumanJacobian.IVariable): boolean => {
        if (v.kind === "heading") return v.axis === "pitch";
        if (v.kind === "place") return v.axis === "y" || forward[v.axis] !== 0;
        return (
          v.bone.startsWith("left") ||
          (!v.bone.startsWith("right") && v.axis === 0)
        );
      },
    );
  const half: IAutoMovieMotionHumanPosture = humanBodyFitFit({
    body,
    posture: preferred,
    start: from,
    variables,
    targets: left,
    bearing: bearing.filter(
      (r: RegExp): boolean => r.test("leftFoot") || r.test("leftToes"),
    ),
  }).posture;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of Object.keys(half.joints) as AutoMovieHumanoidBone[]) {
    const angles: Angles = half.joints[bone]!;
    if (bone.startsWith("left")) {
      joints[bone] = angles;
      joints[HumanArmMirror.opposite(bone)] = angles;
    } else if (!bone.startsWith("right")) joints[bone] = [angles[0], 0, 0];
  }
  const root: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    half.root,
    across,
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(mid, half.root),
      across,
    ),
  );
  const pose: IAutoMovieMotionHumanPosture = {
    ...half,
    root,
    roll: 0,
    joints,
    limbs: {},
  };
  return merit.holds(
    merit.evaluate(humanFitVariablesVector(HUMAN_FIT_VARIABLES_BODY, pose))
      .misses,
  )
    ? pose
    : undefined;
}
type Candidate = IAutoMovieMotionHumanPosture | undefined;

type Angles = NonNullable<IAutoMovieMotionHumanPosture["joints"]["hips"]>;
