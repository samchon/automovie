import type { AutoMovieHumanSide } from "@automovie/interface";
import type { IForm as IMartialArtStanceFormsForm } from "./martial-art-stance-forms/IForm";

/**
 * Prepare a stance form's pelvis turn from the entry heading, degrees: the
 * opening offset as the form opens and the further turn over the back
 * transfer, both away from the lead (clockwise seen from above for a left
 * lead).
 * Parameter form: The form's turns.
 * Parameter lead: The leading foot.
 * Returns: The heading offset, degrees about +Y, at how far the form has
 * opened, a ratio in [0, 1], and the back transfer's ratio, in [0, 1].
 */
export function prepareMartialArtStanceTurn(
  form: Pick<IMartialArtStanceFormsForm, "turn">,
  lead: AutoMovieHumanSide,
): (openRatio: number, recoverRatio: number) => number {
  const sign: number = lead === "left" ? -1 : 1;
  const [opening, recovering] = form.turn;
  return (openRatio: number, recoverRatio: number): number =>
    sign * (opening + recovering * recoverRatio) * openRatio;
}
