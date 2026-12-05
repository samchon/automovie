import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import type { EquineSwimStrokeEnd } from "./EquineSwimStrokeEnd";
import type { IEquineSwimStrokeAngles } from "./IEquineSwimStrokeAngles";
import type { IEquineSwimStrokeEnd } from "./IEquineSwimStrokeEnd";
import { EQUINE_SWIM_STROKE_EVENTS } from "./EQUINE_SWIM_STROKE_EVENTS";
import type { IEquineSwimStrokeJoint } from "./IEquineSwimStrokeJoint";

/** Prepare the horse's fore and hind swimming strokes. */
/**
 * The included joint angles of one horse limb at a phase of its swimming
 * stroke.
 *
 * The fore and hind strokes are distinct cycles read from two underwater-video
 * studies of free swimming horses (Santosuosso et al. 2021, Front Vet Sci
 * 8:752375, forelimb, Tables 1 and 2,
 * https://www.frontiersin.org/articles/10.3389/fvets.2021.752375/full;
 * Santosuosso et al. 2022, Front Vet Sci 8:761500, hindlimb, Tables 1 and 2,
 * https://www.frontiersin.org/articles/10.3389/fvets.2021.761500/full). Each
 * joint moves between its measured mean maximal extension and mean maximal
 * flexion, in the study's own landmark convention, on a minimum-jerk path
 * (Flash and Hogan 1985), so each extreme is reached with zero angular speed at
 * its event. The cycle starts at the fetlock's maximal extension, the forelimb
 * study's cycle definition. The forelimb's protraction spans 13.5 to 73 % of
 * the cycle (Table 2 footnote; the text gives 77.5 %). Its carpus, elbow and
 * fetlock reach maximal flexion early, midway and at the end of protraction;
 * the elbow and carpus reach maximal extension at the end of retraction. The
 * hindlimb's protraction is its measured 0.8 s of a 1.2 s cycle; its stifle,
 * fetlock and tarsus reach maximal flexion in that order and its tarsus,
 * fetlock and stifle maximal extension in mid retraction. Where the studies
 * give an order or a phase name but no percentage, the event's phase is
 * authored inside that phase and stated in `EVENTS`. Shoulder and hip were not
 * measured; the humerus and femur swing between authored slopes, `SWING`.
 * Parameter end: The fore or the hind stroke.
 * Parameter phase: The stroke phase in cycles; any finite number, wrapped to [0,
 * 1).
 * Returns: The three included angles of that end's measured joints and the
 * slope of its upper bone, degrees.
 */
export function prepareEquineSwimStroke(end: EquineSwimStrokeEnd): (phase: number) => IEquineSwimStrokeAngles {
  const events: IEquineSwimStrokeEnd = EQUINE_SWIM_STROKE_EVENTS[end];
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const swing: (since: number) => number = prepareCycle(events.swing, share);
  const upper: (since: number) => number = prepareCycle(events.upper, share);
  const middle: (since: number) => number = prepareCycle(
    events.middle,
    share,
  );
  const lower: (since: number) => number = prepareCycle(events.lower, share);
  return (phase: number): IEquineSwimStrokeAngles => {
    const u: number = phase - Math.floor(phase);
    return {
      swing: swing(u),
      upper: upper(u),
      middle: middle(u),
      lower: lower(u),
    };
  };
}

/**
 * One joint's angle on its two minimum-jerk segments between its extremes.
 */
function prepareCycle(
  joint: IEquineSwimStrokeJoint,
  share: (u: number) => number,
): (phase: number) => number {
  const { flexion, extension, flexed, extended } = joint;
  const toFlexion: number = wrap(flexed - extended);
  return (phase: number): number => {
    const since: number = wrap(phase - extended);
    if (since <= toFlexion)
      return extension + (flexion - extension) * share(since / toFlexion);
    return (
      flexion +
      (extension - flexion) * share((since - toFlexion) / (1 - toFlexion))
    );
  };
}

/**
 * A phase difference in [0, 1).
 */
function wrap(value: number): number {
  return value - Math.floor(value);
}
