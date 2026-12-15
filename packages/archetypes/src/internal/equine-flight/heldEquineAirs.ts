import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import { courbetteEquineAirs } from "./courbetteEquineAirs";
import { pitchEquineAirs } from "./pitchEquineAirs";

/**
 * A held air or a courbette, from the rear the stance rows plan at the air's
 * pitch.
 * @param body The prepared solver.
 * @param cue The air or the courbette.
 * @param rear The stance rows' rear planner from the same start.
 * @returns The air's plan: the rear at its pitch for a held air, the leaps
 * from a levade for a courbette.
 * @throws {RangeError} As `courbette` refuses.
 */
export function heldEquineAirs<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  cue:
    | AutoMovieArchetypeEquineStanceCue.IAir
    | AutoMovieArchetypeEquineStanceCue.ICourbette,
  rear: (
    cue: AutoMovieArchetypeEquineStanceCue.IRear,
  ) => IEquineStanceRowsPlan,
): IEquineStanceRowsPlan {
  const levade: IEquineStanceRowsPlan = rear({
    kind: "rear",
    pitch: pitchEquineAirs(cue.kind === "air" ? cue.air : "levade"),
    from: cue.from,
    entry: cue.entry,
    hold: cue.hold,
    exit: cue.exit,
  });
  return cue.kind === "air"
    ? { ...levade, cue }
    : courbetteEquineAirs(body, cue, levade);
}
