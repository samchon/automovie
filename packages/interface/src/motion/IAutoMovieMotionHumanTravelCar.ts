import type { IAutoMovieMotionHumanSeated } from "./IAutoMovieMotionHumanSeated";
import type { IAutoMovieMotionObstacleAperture } from "./IAutoMovieMotionObstacleAperture";

/**
 * Getting into a car through its door, leg first: standing beside the door, the
 * person puts the leg nearer the car in over the sill while the other leg
 * stands, lowers the pelvis onto the seat, then brings the trailing leg in as
 * the pelvis swivels to face the way the seat faces, the head ducked under the
 * door's top throughout. Register `HumanTravelCar.getIn` to use it.
 *
 * Most drivers enter leg first: 26 of the 30 drivers Chateauroux and Wang
 * (2010) recorded led with one leg, the other 4 sat down with both legs out (as
 * Shippen and May 2016, Applied Ergonomics, summarise). Komaris et al. (2020,
 * International Biomechanics 7:9) describe the leading knee raised and its foot
 * landing under the steering wheel while the other foot pivots on the ground,
 * the buttocks reaching the seat 1.2 to 1.9 s after the descent begins. The
 * leading leg is the one nearer the car, so the entry mirrors between left- and
 * right-hand drive. A foot steps over the sill to the rest the seat declares on
 * its side (`IAutoMovieMotionHumanSeated.ISeat.footrests`) or, with none, comes
 * in free for the action after to place. The hand on the car's side away from
 * the door takes what the seat declares for it
 * (`IAutoMovieMotionHumanSeated.ISeat.handholds`, a driver's steering wheel
 * rim) as the pelvis comes down, placed and turned as a ride holding it is, and
 * keeps it; the other arm hangs. Events: `pivot`, `leadIn`, `seated` and
 * `swung`. The duck bows the trunk, the neck and the head (`BOW`), each by one
 * share of the flexion its range leaves, wherever the crown, inside the door's
 * plane or within `HEAD` of it, would come nearer than `CLEAR` to the opening's
 * top; it is solved at `SAMPLES` instants at plan time and grows and fades over
 * `LEAD` seconds around each, so the head goes down before it reaches the edge.
 *
 * Refused: an opening narrower than the body's chest (`reach` on `aperture`,
 * with the width needed), and one so low that the crown stays above its top
 * even with the bowing joints flexed to the end of their range (`reach` on
 * `aperture`, with the height needed). First pass: the door's leaf is taken as open, and the body is not
 * checked against the door frame beyond the crown's duck.
 */
export namespace IAutoMovieMotionHumanTravelCar {
  /** Parameters of getting in. */
  export interface IParams {
    /**
     * The seat sat on, as `AutoMovieMotionHumanObject.seat` reads it from the
     * car.
     */
    seat: IAutoMovieMotionHumanSeated.ISeat;

    /**
     * The door's opening, as `AutoMovieMotionHumanObject.apertures` reads it
     * from the car.
     */
    through: IAutoMovieMotionObstacleAperture;

    /** Seated hold forwarded to sit, seconds; sit's own when absent. */
    hold?: number;
  }
}
