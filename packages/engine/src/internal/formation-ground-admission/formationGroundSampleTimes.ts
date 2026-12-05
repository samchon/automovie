import { IAutoMovieFormationMotion } from "@automovie/interface";

import { FORMATION_GROUND_SAMPLE_LIMIT } from "./FORMATION_GROUND_SAMPLE_LIMIT";
import { FORMATION_GROUND_SAMPLE_METRES } from "./FORMATION_GROUND_SAMPLE_METRES";

/**
 * Estimate translation, turn, spacing and reform reach, then choose
 * endpoint-inclusive even-time samples with0.5m target and360-step cap.
 *
 * Cue-aware reach gives the gate a physical sampling policy rather than
 * endpoints alone.
 *
 * The cap coarsens resolution, step easing jumps and sequential layout
 * reach/radius assumptions limit a universal spacing guarantee.
 *
 * Inputs are metre radius/reform reach and a cue's second interval; output is a
 * fresh time array.
 *
 * At most361 times are generated per cue; scalar reach arithmetic is
 * fixed-size.
 *
 * The ground coordinator reuses selected member geometry and passes measured
 * reform reach.
 *
 * The caller owns the bounded time array; no cue or sampling session is
 * retained.
 */
export function formationGroundSampleTimes(
  cue: IAutoMovieFormationMotion,
  radius: number,
  reformReach: number,
): number[] {
  // How many times its design reach a spacing change ever holds a member out
  // at, so the arc a turn sweeps it through is measured at the radius it really
  // turns on. Read as a magnitude: a negative scale mirrors a unit rather than
  // shrinking it past nothing, and a mirrored member travels just as far.
  const spread: number = Math.max(
    Math.abs(cue.from.spacingScale.lateral),
    Math.abs(cue.to.spacingScale.lateral),
    Math.abs(cue.from.spacingScale.depth),
    Math.abs(cue.to.spacingScale.depth),
  );
  const reach: number =
    Math.hypot(
      cue.to.translation.x - cue.from.translation.x,
      cue.to.translation.z - cue.from.translation.z,
    ) +
    ((Math.abs(cue.to.facingOffsetDeg - cue.from.facingOffsetDeg) * Math.PI) /
      180) *
      radius *
      spread +
    Math.max(
      Math.abs(cue.to.spacingScale.lateral - cue.from.spacingScale.lateral),
      Math.abs(cue.to.spacingScale.depth - cue.from.spacingScale.depth),
    ) *
      radius +
    // A re-form moves members without moving the unit, so none of the terms
    // above sees it: a crowd changing shape in place has zero translation,
    // zero turn and unit spacing, and would be sampled at its two ends only.
    // The ground between two arrangements is exactly what an author cannot see
    // from either of them.
    reformReach;
  const steps: number = Math.min(
    FORMATION_GROUND_SAMPLE_LIMIT,
    Math.ceil((2 * reach) / FORMATION_GROUND_SAMPLE_METRES),
  );
  const span: number = cue.end - cue.start;
  return [
    cue.start,
    ...Array.from(
      { length: Math.max(0, steps - 1) },
      (_: unknown, index: number): number =>
        cue.start + (span * (index + 1)) / steps,
    ),
    cue.end,
  ];
}
