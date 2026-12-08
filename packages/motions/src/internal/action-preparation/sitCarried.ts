import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";

import { mapHumanActionPlan } from "./mapHumanActionPlan";
import type { Pose as SitCarriedPose } from "./sit-carried/Pose";
import type { SitCarriedContext } from "./sit-carried/SitCarriedContext";
import { prepare as sitCarriedPrepare } from "./sit-carried/prepare";

/**
 * Carry a low sit in the frame of its moving seat. A high mount has already
 * placed its feet in their material supports before preparing its limb
 * trajectories.
 * Parameter context: The sit's start and props.
 * Parameter seat: The seat, read where its carrier stands at the sit's start.
 * Parameter plan: The sit's prepared plan.
 * Parameter declared: Whether the mount already applied its carrier.
 * Returns: The plan in its displayed frames.
 */
export function sitCarried(
  context: SitCarriedContext,
  seat: IAutoMovieMotionHumanSeated.ISeat,
  plan: IAutoMovieMotionHumanActionPlan,
  declared: boolean = false,
): IAutoMovieMotionHumanActionPlan {
  if (declared || seat.carrier === undefined) return plan;
  const subject: string = seat.carrier;
  return mapHumanActionPlan(plan, (source) => {
    const { legsStill: _legsStill, still: _still, ...motion } = source;
    const finite: boolean = source.contacts.some(
      (contact: IAutoMovieMotionHumanContactWindow): boolean =>
        contact.part === "seat" && contact.material !== undefined,
    );
    const carry: SitCarriedPose = sitCarriedPrepare(
      context,
      seat,
      source.end,
      finite ? source.contacts : undefined,
    );
    function wrap(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation) =>
        carry(read(t, projection, evaluation), t);
    }
    return {
      ...motion,
      contacts: source.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow =>
          !finite &&
          (window.part === "seat" ||
            window.part === "leftFoot" ||
            window.part === "rightFoot")
            ? { ...window, support: { kind: "prop", subject } }
            : window,
      ),
      posture: wrap(source.posture.bind(source)),
      preparePosture: (channels) => {
        const read: IAutoMovieMotionHumanActionPlan.Read =
          source.preparePosture?.(channels) ?? source.posture.bind(source);
        return channels.some(
          (channel) =>
            channel === "root" ||
            channel === "leftArm" ||
            channel === "rightArm" ||
            channel === "leftLeg" ||
            channel === "rightLeg",
        )
          ? wrap(read)
          : read;
      },
    };
  });
}
