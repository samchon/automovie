import type { IAutoMovieMotionHumanBaseball } from "../authoring/IAutoMovieMotionHumanBaseball";
import type { IAutoMovieMotionHumanGroupDance } from "../authoring/IAutoMovieMotionHumanGroupDance";
import type { IAutoMovieMotionHumanHeader } from "../body/IAutoMovieMotionHumanHeader";
import type { IAutoMovieMotionHumanStep } from "../foot/IAutoMovieMotionHumanStep";
import type { IAutoMovieMotionHumanAquatic } from "../templates/activity/IAutoMovieMotionHumanAquatic";
import type { IAutoMovieMotionHumanAthletics } from "../templates/activity/IAutoMovieMotionHumanAthletics";
import type { IAutoMovieMotionHumanBallSport } from "../templates/activity/IAutoMovieMotionHumanBallSport";
import type { IAutoMovieMotionHumanExercise } from "../templates/activity/IAutoMovieMotionHumanExercise";
import type { IAutoMovieMotionHumanGymnastics } from "../templates/activity/IAutoMovieMotionHumanGymnastics";
import type { IAutoMovieMotionHumanMartialArt } from "../templates/activity/IAutoMovieMotionHumanMartialArt";
import type { IAutoMovieMotionHumanRacket } from "../templates/activity/IAutoMovieMotionHumanRacket";
import type { IAutoMovieMotionHumanStickBall } from "../templates/activity/IAutoMovieMotionHumanStickBall";
import type { IAutoMovieMotionHumanStretch } from "../templates/activity/IAutoMovieMotionHumanStretch";
import type { IAutoMovieMotionHumanSwim } from "../templates/activity/IAutoMovieMotionHumanSwim";
import type { IAutoMovieMotionHumanSwimImmersed } from "../templates/activity/IAutoMovieMotionHumanSwimImmersed";
import type { IAutoMovieMotionHumanBallet } from "../templates/expression/IAutoMovieMotionHumanBallet";
import type { IAutoMovieMotionHumanDance } from "../templates/expression/IAutoMovieMotionHumanDance";
import type { IAutoMovieMotionHumanStreetDance } from "../templates/expression/IAutoMovieMotionHumanStreetDance";
import type { IAutoMovieMotionHumanTapDance } from "../templates/expression/IAutoMovieMotionHumanTapDance";
import type { IAutoMovieMotionHumanBend } from "../templates/interaction/IAutoMovieMotionHumanBend";
import type { IAutoMovieMotionHumanChestTrap } from "../templates/interaction/IAutoMovieMotionHumanChestTrap";
import type { IAutoMovieMotionHumanCrouch } from "../templates/interaction/IAutoMovieMotionHumanCrouch";
import type { IAutoMovieMotionHumanLieDown } from "../templates/interaction/IAutoMovieMotionHumanLieDown";
import type { IAutoMovieMotionHumanThighTrap } from "../templates/interaction/IAutoMovieMotionHumanThighTrap";
import type { IAutoMovieMotionHumanHammerTurn } from "../templates/locomotion/IAutoMovieMotionHumanHammerTurn";
import type { IAutoMovieMotionHumanKneel } from "../templates/locomotion/IAutoMovieMotionHumanKneel";
import type { IAutoMovieMotionHumanSittingVolley } from "../templates/locomotion/IAutoMovieMotionHumanSittingVolley";
import type { IAutoMovieMotionHumanLexiconSurfaceParams } from "./IAutoMovieMotionHumanLexiconSurfaceParams";

/**
 * Open parameters of the sport lexicon family, keyed by each runtime export
 * name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconSportParams extends IAutoMovieMotionHumanLexiconSurfaceParams {
  /** A phase of a water sport with its named support or prop. */
  aquatic: IAutoMovieMotionHumanAquatic.IParams;

  /** Play a ball or puck with the named field, ice or lacrosse stick. */
  stickBall: IAutoMovieMotionHumanStickBall.IParams;

  /** Move into a floor-seated volleyball receive. */
  HumanSittingVolley: IAutoMovieMotionHumanSittingVolley.ISittingVolley;

  /** Walking-free lunges in place. */
  lunges: Omit<IAutoMovieMotionHumanExercise.IParams, "kind">;

  /** High knees, running in place. */
  highKnees: Omit<IAutoMovieMotionHumanExercise.IParams, "kind">;

  /** A neck stretch to the side. */
  neckStretch: Omit<IAutoMovieMotionHumanStretch.IParams, "kind">;

  /** A shoulder stretch, the arm drawn across the chest. */
  shoulderStretch: Omit<IAutoMovieMotionHumanStretch.IParams, "kind">;

  /** A side stretch, the arm overhead. */
  sideStretch: Omit<IAutoMovieMotionHumanStretch.IParams, "kind">;

  /** A standing quadriceps stretch, the heel drawn to the seat. */
  quadStretch: Omit<IAutoMovieMotionHumanStretch.IParams, "kind">;

  /** The tree pose of yoga. */
  treePose: Omit<IAutoMovieMotionHumanStretch.IParams, "kind">;

  /** A bounce to the beat. */
  bounce: Omit<IAutoMovieMotionHumanDance.IParams, "kind">;

  /** A step-touch to the beat. */
  stepTouch: Omit<IAutoMovieMotionHumanDance.IParams, "kind">;

  /** A box step to the beat: forward, side, close, back, side, close. */
  boxStep: Omit<IAutoMovieMotionHumanDance.IParams, "kind">;

  /** The set position of a sprint start. */
  sprintStart: IAutoMovieMotionHumanAthletics.IParams;

  /** A handstand. */
  handstand: IAutoMovieMotionHumanGymnastics.IParams;

  /** The horse stance of karate and kung fu. */
  horseStance: Omit<IAutoMovieMotionHumanMartialArt.IParams, "kind">;

  /** Straight punches from the horse stance (choku-zuki). */
  karatePunches: Omit<IAutoMovieMotionHumanMartialArt.IParams, "kind">;

  /** Karate's front stance (zenkutsu-dachi). */
  frontStance: Omit<IAutoMovieMotionHumanMartialArt.IParams, "kind">;

  /** The push of tai chi. */
  taiChiPush: Omit<IAutoMovieMotionHumanMartialArt.IParams, "kind">;

  /** Dribbling a basketball. */
  dribble: Omit<IAutoMovieMotionHumanBallSport.IParams, "kind">;

  /** A volleyball dig on the forearms. */
  volleyDig: Omit<IAutoMovieMotionHumanBallSport.IParams, "kind">;

  /** A volleyball set overhead. */
  volleySet: Omit<IAutoMovieMotionHumanBallSport.IParams, "kind">;

  /** A football throw-in. */
  throwIn: Omit<IAutoMovieMotionHumanBallSport.IParams, "kind">;

  /** A football header, the ball driven off the forehead. */
  header: IAutoMovieMotionHumanHeader.IParams;

  /** A football received against the chest and damped in its normal direction. */
  chestTrap: IAutoMovieMotionHumanChestTrap;

  /** A descending football received against the front of a raised thigh. */
  thighTrap: IAutoMovieMotionHumanThighTrap;

  /** Hammer throw turns on authored heel and ball placements, with optional release. */
  hammerTurn: IAutoMovieMotionHumanHammerTurn;

  /** A catcher's crouch behind the plate, the glove presented where given. */
  catcherCrouch: Omit<IAutoMovieMotionHumanBaseball.ICatcherCrouch, "kind">;

  /** Fielding a ground ball. */
  fieldGrounder: Omit<IAutoMovieMotionHumanBaseball.IParams, "kind" | "glove">;

  /** A batter's stance. */
  battingStance: Omit<IAutoMovieMotionHumanBaseball.IParams, "kind" | "glove">;

  /** The ready position of tennis and badminton. */
  readyPosition: Omit<IAutoMovieMotionHumanRacket.IParams, "kind">;

  /** The split step before a return. */
  splitStep: Omit<IAutoMovieMotionHumanRacket.IParams, "kind">;

  /** Addressing the ball in golf. */
  golfAddress: Omit<IAutoMovieMotionHumanRacket.IParams, "kind">;

  /**
   * A two-step shuffle to the left in the fighting stance: the `step` law
   * carrying a boxing or kickboxing guard, a boxer's footwork and not a low
   * basketball stance. It is a row of the lexicon's sport rows and
   * belongs to no family namespace.
   */
  defensiveSlide: Omit<
    IAutoMovieMotionHumanStep.IParams,
    "direction" | "steps"
  >;

  /** The chair pose of yoga: a partial squat held five seconds (provisional). */
  chairPose: Omit<IAutoMovieMotionHumanCrouch.IParams, "depth" | "hold">;

  /**
   * The child's pose of yoga: kneeling, sat back on the heels, ten seconds
   * (provisional).
   */
  childsPose: Omit<IAutoMovieMotionHumanKneel.IParams, "kind" | "hold">;

  /** A hip flexor stretch in the half kneel, twenty seconds (provisional). */
  hipFlexorStretch: Omit<IAutoMovieMotionHumanKneel.IParams, "kind" | "hold">;

  /** The corpse pose of yoga: lying on the back, ten seconds (provisional). */
  corpsePose: Omit<IAutoMovieMotionHumanLieDown.IParams, "kind" | "hold">;

  /**
   * A standing hamstring stretch: a bend down to the right foot, held twenty
   * seconds (provisional).
   */
  toeTouch: Omit<IAutoMovieMotionHumanBend.IParams, "target" | "hold">;

  /** Stay upright at one place on the declared water plane. */
  treadWater: Omit<IAutoMovieMotionHumanSwim.IParams, "kind" | "turn">;

  /** Travel prone along the entry heading with alternating arm strokes and a breathing cue each cycle. */
  frontCrawl: Omit<IAutoMovieMotionHumanSwim.IParams, "kind" | "turn" | "rhythm">;

  /** Travel prone along the entry heading through the pull, recovery, kick and glide. */
  breaststroke: Omit<IAutoMovieMotionHumanSwim.IParams, "kind" | "turn" | "rhythm">;

  /** Travel on the back, head first opposite the entry heading. */
  backstroke: Omit<IAutoMovieMotionHumanSwim.IParams, "kind" | "turn" | "rhythm">;

  /** Stay in place on the back at the declared water plane. */
  floating: Omit<IAutoMovieMotionHumanSwim.IParams, "kind" | "turn" | "rhythm">;

  /** Swim immersed in a staged water volume. */
  swimImmersed: IAutoMovieMotionHumanSwimImmersed;

  /** Tap steps whose strikes sound on the beat's subdivisions. */
  tap: IAutoMovieMotionHumanTapDance.IParams;

  /** A ballet position, pirouette or grand jete. */
  ballet: IAutoMovieMotionHumanBallet.IParams;

  /** A street groove: the rock with its hits, or the moonwalk. */
  streetGroove: IAutoMovieMotionHumanStreetDance.IParams;

  /** A social group dance: a line, a circle or a conga. */
  socialDance: IAutoMovieMotionHumanGroupDance.IParams;
}
