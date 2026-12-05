import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * One arm phrase on a target: the hand visits a place, strokes along a path or
 * oscillates about a pose, on the standard instants of a phrase (Kendon 1980's
 * preparation, stroke, hold and retraction as BML's `ready`, `strokeStart`,
 * `stroke`, `strokeEnd` and `relax`). It is the law the upper-body lexicon's
 * rows are written over: a wave, a tap, a hand at rest on the hip, a wipe
 * across a table are each this law with its phrase, its target and its hand
 * fixed (`HumanUpperRows`), so they share one plan, one set of refusals and one
 * timing.
 *
 * The phrase moves the hand from where the entry pose holds it (its surface's
 * place in the performer's frame) to the target and back, by the vocabulary's
 * own arm phrases (`AutoMovieMotionHumanArmPhrase`: `visit`, `stroke`,
 * `oscillate`), and the composition keeps every other part as the carrier or
 * the entry state has it (`humanBaseUnder`). The target is any
 * `AutoMovieMotionTarget`, read where it is at the phrase's start: a region of
 * one's own body or another's, a prop's point, a point in the performer's
 * frame. An `offset` moves the target's point in the performer's frame (out,
 * up, forward) by shares of the arm's length (upper arm, forearm and hand), so
 * one row fits every body. The hand faces against the target's normal with its
 * fingers up, unless `facing` names it. A phrase that names a `held` prop keeps
 * the hand's grip on it over its whole span and leaves it held, so a hammer, a
 * spoon or a hat moves with the hand; a hand that does not hold it at entry is
 * refused. Such a phrase may name one of the held prop's own points as its
 * working `point` (a cup's lip, a fork's face): that point, not the hand's
 * surface, is brought to the target, the hand's surface placed short of it by
 * the point's lever from the surface in the hand's frame, which the grip keeps
 * fixed, and the hand turned so the point faces into the target, unless
 * `facing` names the turn. Both hands may perform one phrase on one clock (a
 * clap, palms rubbed together), each hand's offset mirrored by its side, so two
 * hands sent to one median target meet there; such a phrase holds no prop.
 *
 * Timing: the preparation is a travel of the distance from the hand to the
 * phrase's first goal (a stroke's start, otherwise the target) and the
 * retraction one of the distance back from its last, the target
 * (`humanTimingTransport`); a visit's stroke is instant and its
 * hold the named `hold` pause (a beat when absent); a stroke takes one travel
 * of its path's length; an oscillation takes `cycles` beats. The manner's tempo
 * scales every phase and its extent and curvature reach the phrase
 * (`motionManner`). Events: the phrase's instants.
 */
/**
 * Select the acting hands and admit each requested held prop and site.
 */
export const selectArmPhraseHands = function selectHands(
  p: Pick<IAutoMovieMotionHumanArmPhrase.IParams, "hand" | "held" | "point">,
  holds: IAutoMovieMotionHumanEntryState["holds"],
): readonly AutoMovieHumanSide[] {
  const sides: readonly AutoMovieHumanSide[] =
    p.hand === "both" ? ["left", "right"] : [p.hand ?? "right"];
  if (
    p.held !== undefined &&
    (sides.length !== 1 || holds[sides[0]!] !== p.held)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "held",
      value: p.held,
      reason:
        sides.length !== 1
          ? `a phrase of both hands names no held prop, but names ${p.held}`
          : `the ${sides[0]!} hand does not hold ${p.held} at the phrase's start`,
      fix: "take the prop up in that hand first",
    });
  if (p.point !== undefined && p.held === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "point",
      value: p.point,
      reason: `the working point ${p.point} belongs to no held prop`,
      fix: "name the prop the hand holds as `held`, or drop `point` to bring the hand's surface",
    });
  return sides;
};
