import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesAimed,
} from "@automovie/interface";

/** A hand approaching a named prop site at the opening of the action. */
export function aimedSite(length: Context.IData<IAutoMovieMotionHumanPhasesAimed>) {
  const { reach, target } = length;
  if (typeof reach === "number" || reach.type !== "effector" ||
      reach.target.type !== "site" || !reach.target.entity || (reach.target.along ?? 0) !== 0 ||
      reach.limb !== `${reach.side}Arm`) return;
  const { entity, site } = reach.target;
  if (typeof target !== "number" && (target.side !== reach.side || target.target.type !== "site" ||
      target.target.entity !== entity || target.target.site !== site || (target.target.along ?? 0) !== 0)) return;
  const { effector, side } = reach;
  if (effector && (effector.type !== "hand" || effector.side !== side)) return;
  const surface = effector?.surface ?? "palm";
  // A fingertip or pad has its own measured station on the distal bone.
  if (surface === "wrist" || surface === "fist" || surface === "handBack") return;
  const socket = `${surface}${side === "left" ? "Left" : "Right"}` as const;
  return { entity, site, socket, side };
}
