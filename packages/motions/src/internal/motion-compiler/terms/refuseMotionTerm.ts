import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IMotionRefusal } from "./IMotionRefusal";
import type { IMotionViolation } from "./IMotionViolation";

/** Report a refused term as the finding its author repairs. */
export function refuseMotionTerm(
  refusal: IMotionRefusal,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  const { path, second }: IMotionRefusal = refusal;
  switch (refusal.type) {
    case "reach":
      return refuseHumanMotion({
        kind: "reach",
        axis: path,
        value: refusal.missing,
        reason: `the target lies ${refusal.missing} m beyond the limb's reach`,
        fix: "move the target nearer, or let the body lean or step",
      }, second);
    case "range":
      return refuseHumanMotion({
        kind: "reach",
        axis: path,
        value: refusal.bone,
        reason: `no pose meets the target with ${refusal.bone} inside its range`,
        fix: "turn or move the target, or declare a freedom of the contact",
      }, second);
    case "support":
      return refuseHumanMotion({
        kind: "reach",
        axis: path,
        value: refusal.limbs,
        reason: `no place of the pelvis keeps the contacts of ${refusal.limbs.join(", ")}`,
        fix: "bring the supports nearer to each other or release one",
      }, second);
    case "clearance":
      return refuseHumanMotion({
        kind: "reach",
        axis: path,
        value: refusal.distance,
        feasible: {
          kind: "range",
          minimum: refusal.margin,
          maximum: null,
          unit: "m",
        },
        reason: `${refusal.pair[0]} comes within ${refusal.distance} m of ${refusal.pair[1]}`,
        fix: "move the obstacle, the target or the route",
      }, second);
    case "uncertain":
      return refuseHumanMotion({
        kind: "reach",
        axis: path,
        value: refusal.span,
        reason: `${refusal.margin} is unproven between ${refusal.span[0]} and ${refusal.span[1]} s`,
        fix: "leave more room or declare the contact",
      }, second ?? refusal.span[0]);
    case "duration":
      return refuseHumanMotion({
        kind: "parameter",
        axis: path,
        value: refusal.seconds,
        feasible: {
          kind: "range",
          minimum: refusal.least,
          maximum: refusal.greatest,
          unit: "s",
        },
        reason: refusal.seconds < refusal.least
          ? `the path takes at least ${refusal.least} s`
          : `the path takes at most ${refusal.greatest} s`,
        fix: "give a length the path admits",
      }, second);
    case "path":
      return refuseHumanMotion({
        kind: "reach",
        axis: path,
        value: refusal.fraction,
        reason: `the effector follows only a share of ${refusal.fraction} of its path`,
        fix: "shorten the path or move its frame nearer",
      }, second);
    case "coupled":
      return refuseHumanMotion({
        kind: "reach",
        axis: path,
        value: refusal.violations,
        reason: `the requirements do not hold together: ${refusal.violations.map((
          { path: violated, amount }: IMotionViolation,
        ): string => `${violated} by ${amount}`).join(", ")}`,
        fix: "relax or separate one of the named requirements",
      }, second);
    case "fixed":
      return refuseHumanMotion({
        kind: "channel",
        axis: path,
        value: refusal.bones,
        reason: `${refusal.by} already moves ${refusal.bones.join(", ")}`,
        fix: "state both operations in one together, or separate their times",
      }, second);
    case "loop":
      return refuseHumanMotion({
        kind: "participant",
        axis: path,
        value: refusal.loop,
        reason: `each operation waits for the next: ${[...refusal.loop, refusal.loop[0]].join(" -> ")}`,
        fix: "let one of them read a target that does not depend on the others",
      }, second);
  }
}
