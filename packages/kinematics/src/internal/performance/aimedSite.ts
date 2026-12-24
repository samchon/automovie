import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieCompilerModel as Model,
} from "@automovie/interface";

import type { IAimedPoint } from "./IAimedPoint";
import { humanSite } from "./humanSite";

/** A hand approaching a named prop site, or a site of its own body, at the opening of the action. */
export function aimedSite(
  length: Context.IData<IAutoMovieMotionHumanPhasesAimed | IAutoMovieMotionHumanPhasesTransport>,
): { point: IAimedPoint; socket: Model.IHumanoidSite["site"] | "leftHand" | "rightHand"; side: AutoMovieHumanSide } | undefined {
  const { reach } = length;
  const target = length.type === "aimed" ? length.target : undefined;
  if (typeof reach === "number" || reach.type !== "effector" ||
      reach.target.type !== "site" || (reach.target.along ?? 0) !== 0 ||
      reach.limb !== `${reach.side}Arm`) return undefined;
  const { entity, site } = reach.target;
  if (target !== undefined && typeof target !== "number" && (target.side !== reach.side || target.target.type !== "site" ||
      target.target.entity !== entity || target.target.site !== site || (target.target.along ??
        0) !== 0)) return undefined;
  const { effector, side } = reach;
  if (effector && (effector.type !== "hand" ||
    effector.side !== side))
    return undefined;
  const surface = effector?.surface ?? "palm";
  // The wrist is the hand bone's origin. Every other surface has its own station.
  const socket = surface === "wrist"
    ? `${side}Hand` as const
    : `${surface}${side === "left" ? "Left" : "Right"}` as const;
  if (entity) return { point: { type: "prop", entity, site }, socket, side };
  return humanSite(site)
    ? { point: { type: "own", site }, socket, side }
    : undefined;
}
