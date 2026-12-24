import type { IAutoMovieMotionHumanPartKeepClear } from "../../../command/IAutoMovieMotionHumanPartKeepClear";
import type { IAutoMovieMotionHumanSeated } from "./IAutoMovieMotionHumanSeated";

/**
 * Getting into a car through its door, leg first: standing beside the door, the
 * person puts the leg nearer the car in over the sill while the other leg
 * stands, lowers the pelvis onto the seat, then brings the trailing leg in as
 * the pelvis swivels to face the way the seat faces, the head kept under the
 * door's top.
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
 * rim) as the pelvis comes down and keeps it; the other arm hangs. Events:
 * `leadIn`, `seated` and `swung`.
 *
 * Give the opening with the door's leaf already open.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanTravelCar {
  /** Parameters of getting in. */
  export interface IParams {
    /**
     * The seat sat on, as `AutoMovieMotionHumanObject.seat` reads it from the
     * car.
     */
    seat: IAutoMovieMotionHumanSeated.ISeat;

    /** The door's opening, as `AutoMovieMotionHumanObject.aperture` names it. */
    through: IAutoMovieMotionHumanPartKeepClear.IAperture;

    /** Seated hold, seconds; 1 when absent. */
    hold?: number;
  }
}
