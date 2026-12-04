import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";
import type * as EquineBodyPose from "../../equine-body-placement/EquineBodyPose";
import type { IPlan } from "../../equine-footing/EquineStanceRows";

import { pitch } from "./pitch";
import { courbette } from "./courbette";

/**
 * A held air or a courbette, from the rear the stance rows plan at the air's
 * pitch.
 * Parameter body: The prepared solver.
 * Parameter cue: The air or the courbette.
 * Parameter rear: The stance rows' rear planner from the same start.
 * Returns: The air's plan: the rear at its pitch for a held air, the leaps
 * from a levade for a courbette.
 * As `courbette` refuses.
 */
export function held<Id extends string, D extends string>(
  body: EquineBodyPose.IPrepared<Id, D>,
  cue:
    | AutoMovieArchetypeEquineStanceCue.IAir
    | AutoMovieArchetypeEquineStanceCue.ICourbette,
  rear: (
    cue: AutoMovieArchetypeEquineStanceCue.IRear,
  ) => IPlan,
): IPlan {
  const levade: IPlan = rear({
    kind: "rear",
    pitch: pitch(cue.kind === "air" ? cue.air : "levade"),
    from: cue.from,
    entry: cue.entry,
    hold: cue.hold,
    exit: cue.exit,
  });
  return cue.kind === "air"
    ? { ...levade, cue }
    : courbette(body, cue, levade);
}
