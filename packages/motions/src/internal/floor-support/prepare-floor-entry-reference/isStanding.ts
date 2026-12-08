import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";
import { BASES } from "./BASES";

/**
 * Whether a floor law is entered standing, refusing a base it has no way down
 * from.
 * Parameter context: The action's context.
 * Parameter action: The law's name, for the refusal.
 * Returns: `true` standing, `false` kneeling or crouched.
 * `base` on `base` for any other base, naming it and
 * the accepted ones.
 */
export function isStanding(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  action: string,
): boolean {
  const kind: IAutoMovieMotionHumanBase.Kind = context.entry.base.kind;
  if (kind === "standing") return true;
  if (kind === "kneeling" || kind === "crouched") return false;
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "base",
    value: kind,
    feasible: { kind: "alternatives", values: [...BASES] },
    reason: `${action} gets down onto the floor from standing, kneeling or crouched, and the body is ${kind} where it starts`,
    fix: "end the act before it on the feet or on the hands and knees; getting up from lying, sitting or hanging is not in the vocabulary yet",
  });
}
