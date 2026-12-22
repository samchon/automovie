import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesTransport,
} from "@automovie/interface";

import { aimedPoint } from "./aimedPoint";
import type { IAimedPoint } from "./IAimedPoint";

/** A hand approaching a place that the clock can measure at the opening of the action. */
export function aimedSite(
  length: Context.IData<IAutoMovieMotionHumanPhasesAimed | IAutoMovieMotionHumanPhasesTransport>,
): { point: IAimedPoint; socket: Model.IHumanoidSite["site"] | "leftHand" | "rightHand"; side: AutoMovieHumanSide } | undefined {
  const { reach } = length;
  const grip = length.type === "aimed" && typeof length.target !== "number" ? length.target : undefined;
  if (typeof reach === "number" || reach.type !== "effector" || reach.limb !== `${reach.side}Arm`) return undefined;
  // The width of a grip is that of the very site the hand goes to.
  if (grip && (grip.side !== reach.side || grip.target.type !== "site" || reach.target.type !== "site" ||
      grip.target.entity !== reach.target.entity || grip.target.site !== reach.target.site || grip.target.along)) return undefined;
  const { effector, side } = reach;
  if (effector && (effector.type !== "hand" || effector.side !== side)) return undefined;
  const surface = effector?.surface ?? "palm";
  // The wrist is the hand bone's origin. Every other surface has its own station.
  const socket = surface === "wrist" ? `${side}Hand` as const
    : `${surface}${side === "left" ? "Left" : "Right"}` as const;
  const point: IAimedPoint | undefined = aimedPoint(reach.target);
  return point && { point, socket, side };
}
