import type {
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanChiSau,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanRacket,
  IAutoMovieMotionHumanStretch,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { AutoMovieMotionHumanChainMutual } from "./AutoMovieMotionHumanChainMutual";

/**
 * The chain methods of exercise, dance and sport: the bodyweight exercises, the
 * static stretches, the dance steps, and the positions and techniques of
 * athletics, gymnastics, martial arts, ball sports, baseball, racket sports and
 * swimming.
 */
export class AutoMovieMotionHumanChainSport extends AutoMovieMotionHumanChainMutual {
  /**
   * Perform a standing bodyweight exercise counted in repetitions: a squat, a
   * lunge, high knees or a jumping jack.
   *
   * @param params The exercise's {@link IAutoMovieMotionHumanExercise.IParams}.
   *   `kind` is required. `count` is the repetitions, a whole number of at
   *   least 1; 3 when absent. `tempo` gives the lowering, bottom pause and rise
   *   in seconds (2, 0 and 1 when absent), and each repetition adds 0.3 s at
   *   the top. A `count` below 1 or a negative tempo phase is a `parameter`
   *   refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public exercise(
    params: IAutoMovieMotionHumanExercise.IParams,
    anchor?: string,
  ): this {
    return this.act("exercise", params, anchor);
  }

  /**
   * Hold and release a standing static stretch or yoga pose.
   *
   * @param params The stretch's {@link IAutoMovieMotionHumanStretch.IParams}.
   *   `kind` is required. The side is `right` and the depth `moderate` when
   *   absent. `hold` is the seconds held at the end of the range, at least 0;
   *   30 when absent, after 1.5 s to enter and before 1.5 s to release. A
   *   negative `hold` is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public stretch(
    params: IAutoMovieMotionHumanStretch.IParams,
    anchor?: string,
  ): this {
    return this.act("stretch", params, anchor);
  }

  /**
   * Dance a solo step locked to a declared beat: a bounce, a sway or a
   * step-touch.
   *
   * @param params The dance's {@link IAutoMovieMotionHumanDance.IParams}. `kind`
   *   is required. `bpm` is the tempo in beats a minute, 120 when absent;
   *   `count` is the beats, a whole number of at least 1, 8 when absent. `lock`
   *   puts the beats on a cue track's instants instead. A `count` below 1, or
   *   waltz timing for a step other than the box step, is a `parameter`
   *   refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public dance(
    params: IAutoMovieMotionHumanDance.IParams,
    anchor?: string,
  ): this {
    return this.act("dance", params, anchor);
  }

  /**
   * Take the sprint start's crouch into the set position, held to the gun.
   *
   * @param params The start's {@link IAutoMovieMotionHumanAthletics.IParams},
   *   all optional. The front foot is `left` when absent, unless placed blocks
   *   (`on`) choose it. `hold` is the seconds in the set, at least 0; 1.5 when
   *   absent. `drive` is the seconds from the gun to the front block's exit,
   *   positive; the action ends at the gun when absent. A negative `hold` or a
   *   `drive` of 0 or less is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public athletics(
    params: IAutoMovieMotionHumanAthletics.IParams = {},
    anchor?: string,
  ): this {
    return this.act("athletics", params, anchor);
  }

  /**
   * Kick up into a handstand from standing, hold it and step down.
   *
   * @param params The handstand's
   *   {@link IAutoMovieMotionHumanGymnastics.IParams}, all optional. `hold` is
   *   the seconds held inverted, at least 0; 2 when absent. A negative `hold`
   *   is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public gymnastics(
    params: IAutoMovieMotionHumanGymnastics.IParams = {},
    anchor?: string,
  ): this {
    return this.act("gymnastics", params, anchor);
  }

  /**
   * Perform a martial-art technique: a horse stance, a choku-zuki or a tai chi
   * push.
   *
   * @param params The form's {@link IAutoMovieMotionHumanMartialArt.IParams}.
   *   `kind` is required. `count` is a choku-zuki series' punches, a whole
   *   number of at least 1; 4 when absent. `hold` is the seconds the stance is
   *   held, at least 0; 1 when absent. A `count` below 1 or a negative `hold`
   *   is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public martialArt(
    params: IAutoMovieMotionHumanMartialArt.IParams,
    anchor?: string,
  ): this {
    return this.act("martialArt", params, anchor);
  }

  /**
   * Roll wing chun's sticky hands with a partner, both forearms in contact
   * through a small vertical circle; the partner performs it naming this one.
   *
   * @param params The drill's {@link IAutoMovieMotionHumanChiSau.IParams}.
   *   `partner` is required. `count` is the roll cycles, a whole number of at
   *   least 1; 4 when absent. `duration` sets the drill's seconds instead. A
   *   partner who is the performer is a `participant` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public chiSau(
    params: IAutoMovieMotionHumanChiSau.IParams,
    anchor?: string,
  ): this {
    return this.act("chiSau", params, anchor);
  }

  /**
   * Perform a team ball skill: a dribble, a pass, a shot, a throw-in, a
   * handball throw or a volleyball skill.
   *
   * @param params The skill's {@link IAutoMovieMotionHumanBallSport.IParams}.
   *   `kind` is required. A court release needs `prop`, the ball already held.
   *   `at` is the aim point in world metres, and `flightSeconds` the positive
   *   seconds from the release to the ball passing it. `count` is a dribble's
   *   bounces, a whole number of at least 1; 4 when absent. A `count` below 1,
   *   a release without `prop`, or a release other than a dribble without `at`,
   *   is a `parameter` refusal; a throw-in aim point the throw cannot reach is
   *   a `reach` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public ballSport(
    params: IAutoMovieMotionHumanBallSport.IParams,
    anchor?: string,
  ): this {
    return this.act("ballSport", params, anchor);
  }

  /**
   * Take a baseball position: the catcher's crouch, a ground ball or the
   * batting stance.
   *
   * @param params The position's {@link IAutoMovieMotionHumanBaseball.IParams}.
   *   `kind` is required. `hold` is the seconds held, at least 0; 1 when
   *   absent. A negative `hold` is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public baseball(
    params: IAutoMovieMotionHumanBaseball.IParams,
    anchor?: string,
  ): this {
    return this.act("baseball", params, anchor);
  }

  /**
   * Take a racket or golf position (the ready position, a split step or the
   * golf address) or play a racket stroke (tennis, badminton, table tennis,
   * squash or padel).
   *
   * @param params The position or stroke's
   *   {@link IAutoMovieMotionHumanRacket.IParams}. `kind` is required. The hand
   *   is `right` when absent. `hold` is the seconds a position is held, at
   *   least 0; 0.6 when absent. `implement` is the held racket, and `contactAt`
   *   the striking face's centre at the stroke, in world metres. A negative
   *   `hold` is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public racket(
    params: IAutoMovieMotionHumanRacket.IParams,
    anchor?: string,
  ): this {
    return this.act("racket", params, anchor);
  }

  /**
   * Append a stroke, stationary tread, float, or scripted falter on a
   * horizontal water plane. A dog-paddle trajectory can turn as it advances.
   *
   * @param params The swim's {@link IAutoMovieMotionHumanSwim.IParams}. `kind`
   *   is required. `water` is the water's height in world metres; the entry
   *   root's height plus the chest's when absent. `count` is the cycles, 3 when
   *   absent; a falter has exactly 1. `turn` is a dog-paddle trajectory's heading
   *   change in degrees, from -90 to 90, and must be 0 for any other kind. A
   *   `count` below 1, a falter `count` other than 1, or a `turn` outside its
   *   range is a `parameter` refusal.
   * @param anchor Optional id that other chains sync to or cut on this action.
   * @returns The chain.
   */
  public swim(
    params: IAutoMovieMotionHumanSwim.IParams,
    anchor?: string,
  ): this {
    return this.act("swim", params, anchor);
  }
}
