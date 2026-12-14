import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFramePrepared } from "../../stair-contact/IHumanFramePrepared";
import { prepareSupportContactForm } from "../../support-contacts/prepareSupportContactForm";
import type { IExtent } from "../../terrain/crossing-surface/IExtent";
import type { VaultPhase } from "./VaultPhase";

/**
 * Guide the through knee between the bearing palm and the opposite foot.
 * A toe waypoint alone leaves either bend of the leg available. In a deep
 * fold that lets the shin pass through the arm or the other knee during
 * interpolation, even when both endpoint soles clear the top.
 */
export function prepareVaultTargets(
  body: IAutoMovieMotionHumanBody,
  frame: IHumanFramePrepared,
  local: IAutoMovieRigidTransform,
  deck: IExtent,
  hand: AutoMovieHumanSide,
  support: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  lift: number,
): (
  feet: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  phase: VaultPhase,
  moving: AutoMovieHumanSide,
) => IAutoMovieMotionHumanBodyFitTypes.ITarget[] {
  type Target = IAutoMovieMotionHumanBodyFitTypes.ITarget;
  const form: ReturnType<typeof prepareSupportContactForm> =
    prepareSupportContactForm(body, true, undefined, ["leftToes", "rightToes"]);
  const left: ReturnType<typeof form> = form({
    part: "leftFoot",
    kind: "bear",
  });
  const right: ReturnType<typeof form> = form({
    part: "rightFoot",
    kind: "bear",
  });
  const step: AutoMovieHumanSide = hand === "right" ? "left" : "right";
  const { thighRadius, hipHalfWidth, hipHeight }: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const middle: number = (deck.left + deck.right) / 2;
  const near: IAutoMovieVector3 = {
    x: middle,
    y: lift + thighRadius,
    z: deck.near - thighRadius,
  };
  const spread: number = hipHalfWidth + thighRadius;
  const grounded: Target[] = [across("left", spread), across("right", -spread)];
  return (
    feet: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    phase: VaultPhase,
    moving: AutoMovieHumanSide,
  ): Target[] => {
    const rising: boolean = phase === "fold" || phase === "rise";
    const targets: Target[] = [
      rising && moving === "left"
        ? { bone: "leftToes", goal: feet.left }
        : left(feet.left).target,
      rising && moving === "right"
        ? { bone: "rightToes", goal: feet.right }
        : right(feet.right).target,
      support,
    ];
    if (phase === "ground") targets.push(...grounded);
    else if (rising) {
      // The through knee leads at the lip. Hold the toe on its horizontal
      // path and let its height follow the available shin length.
      const fold: boolean = moving === hand && phase === "fold";
      if (fold) {
        targets[moving === "left" ? 0 : 1] = {
          bone: `${moving}Toes`, frame: local, goal: frame.local(feet[moving]), axes: ["x", "z"],
        };
        targets.push({
          bone: "hips",
          frame: local,
          axes: ["z"],
          goal: { x: 0, y: 0, z: deck.near },
        });
      }
      targets.push({
        bone: `${moving}LowerLeg`,
        frame: local,
        goal: near,
        axes: fold ? ["x", "y", "z"] : moving === hand ? ["x", "y"] : ["y"],
      });
      if (fold) targets.push(across(step, frame.local(feet[step]).x));
    } else if (phase === "cross" || phase === "reach") {
      // Open the knee from the centre line to the landing side while the
      // other shin stays above its foot. The knee rises from just above
      // the toe to one thigh radius below the standing hip.
      const x: number = frame.local(feet[hand]).x;
      const far: number = hipHeight - thighRadius;
      targets.push(
        {
          bone: `${hand}LowerLeg`,
          frame: local,
          axes: ["x", "y"],
          goal: phase === "cross"
            ? { x: (middle + x) / 2, y: (near.y + far) / 2, z: 0 }
            : { x, y: far, z: 0 },
        },
        across(step, frame.local(feet[step]).x),
      );
    } else if (phase === "split") {
      // On landing the leading knee is still between its crossing line
      // and the foot. It settles above that foot as the other leg leaves.
      const x: number = frame.local(feet[hand]).x;
      targets.push(
        across(step, frame.local(feet[step]).x),
        across(hand, moving === hand ? (middle + x) / 2 : x),
      );
    }
    return targets;
  };

  function across(side: AutoMovieHumanSide, x: number): Target {
    return {
      bone: `${side}LowerLeg`,
      frame: local,
      goal: { x, y: 0, z: 0 },
      axes: ["x"],
    };
  }
}
