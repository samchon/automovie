import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import { humanSkeletonMathFromAxisAngle } from "../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import { HUMAN_SPOKEN_VISEMES } from "./HUMAN_SPOKEN_VISEMES";
import type { IHumanJawRig } from "./IHumanJawRig";
import { humanJawAngles } from "./humanJawAngles";

/**
 * The jaw's motion under each of Meta's visemes but `sil`, from the lower
 * teeth's motion in MakeHuman's `visemes02` target of its name.
 *
 * HM08's lower teeth move rigidly under a viseme's target, so their fitted
 * motion `H = (R, t)` (`fitHumanFaceUnitJaw`) is the jaw's. The jaw joint
 * turns by `R` about its pivot `p`, the clinical angles of `R`
 * (`humanJawAngles`), and leaves as `residual` the slide that turn misses of
 * `H`, `t - (p - R p)`, which the viseme's target carries on the skin and on
 * the lower mouth parts as a jaw channel's residual is carried (Derived).
 *
 * Reference: MakeHuman community, `visemes02` targets (CC0), the 15 visemes
 * of Meta's Oculus Lipsync (`viseme_sil` .. `viseme_U`).
 *
 * For a registered jaw only the donor's opening drives the calibrated
 * opening arc. Its effective hinge already supplies the paired condyle
 * slide. A donor's independent translation or side turn cannot establish
 * the recipient's excursion during speech. Explicit guided side and
 * protrusion commands remain available separately. The original fit is
 * retained to subtract rigid motion from donor skin displacements.
 *
 * @param jaw The pivot, lower incisors and optional anatomical registration.
 * @param fit The lower teeth's motion in a target, or `null` without it.
 * @returns Each viseme's jaw motion at weight 1, named `viseme_<name>`, in
 *   Meta's order.
 */
export function deriveHumanVisemeJaws(
  jaw: Pick<IHumanJawRig, "pivot" | "incisor" | "registration">,
  fit: (name: string) => IHumanRigidMotion | null,
): IHumanJawRig.IMotion[] {
  const p: AutoMovieVector3Tuple = jaw.pivot;
  const lever: AutoMovieVector3Tuple = [
    jaw.incisor[0] - p[0],
    jaw.incisor[1] - p[1],
    jaw.incisor[2] - p[2],
  ];
  const motions: IHumanJawRig.IMotion[] = [];
  for (const viseme of HUMAN_SPOKEN_VISEMES) {
    const channel: string = `viseme_${viseme}`;
    const motion: IHumanRigidMotion | null = fit(channel);
    if (motion === null) continue;
    // The turn's sign so its scalar part is not negative, as the engine
    // aligns a joint's quaternion with the identity's.
    const sign: number = motion.rotation[3] < 0 ? -1 : 1;
    let rotation: AutoMovieQuaternionTuple = motion.rotation;
    const residual: AutoMovieVector3Tuple = [0, 0, 0];
    let [flexion, abduction, twist] = humanJawAngles(
      rotation,
      jaw.registration?.axes,
    );
    if (jaw.registration) {
      flexion =
        Math.max(0, Math.min(flexion, jaw.registration.metric.flexionLimit));
      abduction = 0;
      twist = 0;
      rotation =
        humanSkeletonMathFromAxisAngle(jaw.registration.axes[2], -flexion);
    } else {
      rotation =
        rotation.map((c: number): number => sign * c) as AutoMovieQuaternionTuple;
      const turned: AutoMovieVector3Tuple = humanSkeletonMathRotate(
        rotation,
        p,
      );
      for (let i: number = 0; i < 3; ++i)
        residual[i] = motion.translation[i]! - (p[i]! - turned[i]!);
    }
    const arm: AutoMovieVector3Tuple = humanSkeletonMathRotate(rotation, lever);
    motions.push({
      channel,
      flexion,
      abduction,
      twist,
      rotation,
      residual,
      incisorShift: [
        arm[0] + p[0] + residual[0] - jaw.incisor[0],
        arm[1] + p[1] + residual[1] - jaw.incisor[1],
        arm[2] + p[2] + residual[2] - jaw.incisor[2],
      ],
    });
  }
  return motions;
}
