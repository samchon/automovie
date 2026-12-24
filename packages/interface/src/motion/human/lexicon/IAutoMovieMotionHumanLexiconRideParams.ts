import type { IAutoMovieMotionHumanHoldHandles } from "../custody/IAutoMovieMotionHumanHoldHandles";
import type { IAutoMovieMotionHumanHandrimStroke } from "../hand/IAutoMovieMotionHumanHandrimStroke";
import type { IAutoMovieMotionHumanLunge } from "../templates/activity/IAutoMovieMotionHumanLunge";
import type { IAutoMovieMotionHumanPolo } from "../templates/activity/IAutoMovieMotionHumanPolo";
import type { IAutoMovieMotionHumanBicycleEffort } from "../templates/carrier/IAutoMovieMotionHumanBicycleEffort";
import type { IAutoMovieMotionHumanBikeGuide } from "../templates/carrier/IAutoMovieMotionHumanBikeGuide";
import type { IAutoMovieMotionHumanBikeTransfer } from "../templates/carrier/IAutoMovieMotionHumanBikeTransfer";
import type { IAutoMovieMotionHumanMounted } from "../templates/carrier/IAutoMovieMotionHumanMounted";
import type { IAutoMovieMotionHumanRide } from "../templates/carrier/IAutoMovieMotionHumanRide";
import type { IAutoMovieMotionHumanDrape } from "../templates/everyday/IAutoMovieMotionHumanDrape";
import type { IAutoMovieMotionHumanBoard } from "../templates/interaction/IAutoMovieMotionHumanBoard";
import type { IAutoMovieMotionHumanClasp } from "../templates/interaction/IAutoMovieMotionHumanClasp";
import type { IAutoMovieMotionHumanFloatBeside } from "../templates/interaction/IAutoMovieMotionHumanFloatBeside";
import type { IAutoMovieMotionHumanLanceCouch } from "../templates/interaction/IAutoMovieMotionHumanLanceCouch";
import type { IAutoMovieMotionHumanLasso } from "../templates/interaction/IAutoMovieMotionHumanLasso";
import type { IAutoMovieMotionHumanLeadAnimal } from "../templates/interaction/IAutoMovieMotionHumanLeadAnimal";
import type { IAutoMovieMotionHumanRoman } from "../templates/interaction/IAutoMovieMotionHumanRoman";
import type { IAutoMovieMotionHumanSabre } from "../templates/interaction/IAutoMovieMotionHumanSabre";
import type { IAutoMovieMotionHumanTrick } from "../templates/interaction/IAutoMovieMotionHumanTrick";
import type { IAutoMovieMotionHumanUnseat } from "../templates/interaction/IAutoMovieMotionHumanUnseat";

/**
 * Open parameters of the ride lexicon family, keyed by each runtime export
 * name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconRideParams {
  /** Ride a moving support, seated on it. */
  ride: IAutoMovieMotionHumanRide.IParams;

  /** Push a wheelchair through its handrims. */
  HumanHandrimStroke: IAutoMovieMotionHumanHandrimStroke;

  /** Rise to the pedals, then return to the bicycle saddle. */
  HumanBicycleEffort: IAutoMovieMotionHumanBicycleEffort;

  /** Transfer between ground support and a staged bicycle. */
  HumanBikeTransfer: IAutoMovieMotionHumanBikeTransfer;

  /** Wheel a rolling bicycle by hand, walking beside it. */
  HumanBikeGuide: IAutoMovieMotionHumanBikeGuide;
  /** Hold an animal's moving lead in one hand over an authored walk. */
  leadAnimal: IAutoMovieMotionHumanLeadAnimal;

  /**
   * Lunge a horse from the circle's centre, turning on the spot with the line
   * in one hand and the whip in the other, changing hands at a change of rein.
   */
  HumanLunge: IAutoMovieMotionHumanLunge;

  /** Walk behind a drawn implement holding its two handles, as a ploughman does. */
  HumanHoldHandles: IAutoMovieMotionHumanHoldHandles;

  /**
   * Slide off a swimming horse to its upstream side and float beside it,
   * holding its mane.
   */
  HumanFloatBeside: IAutoMovieMotionHumanFloatBeside;

  /**
   * Perform ordered seat figures on a moving carrier, acquiring and releasing
   * named supports.
   */
  HumanMounted: IAutoMovieMotionHumanMounted;

  /**
   * Leave a moving saddle against one's will: thrown, pulled down, dragged,
   * stepping clear or slumped.
   */
  HumanUnseat: IAutoMovieMotionHumanUnseat;

  /**
   * Strike a ground ball with a polo mallet from the saddle, forehand or
   * backhand, on either side.
   */
  HumanPolo: IAutoMovieMotionHumanPolo.IPolo;

  /**
   * Board a moving carrier's seat at speed, from the ground, a height or
   * another carrier.
   */
  HumanBoard: IAutoMovieMotionHumanBoard;

  /**
   * Hold on to a partner's bone or another prop's contact while keeping one's
   * own support.
   */
  HumanClasp: IAutoMovieMotionHumanClasp;

  /** Lie limp across a saddle, carried. */
  HumanDrape: IAutoMovieMotionHumanDrape;

  /** Perform trick-riding figures on a moving horse's trick saddle. */
  HumanTrick: IAutoMovieMotionHumanTrick;

  /** Stand with one foot on each of two horses moving side by side. */
  HumanRoman: IAutoMovieMotionHumanRoman;

  /** Swing, throw and dally a lariat from the saddle at a moving animal. */
  HumanLasso: IAutoMovieMotionHumanLasso;

  /**
   * Carry a cavalry sabre at the slope from the saddle and bring it to the
   * engage at the charge.
   */
  HumanSabre: IAutoMovieMotionHumanSabre;

  /**
   * Couch a lance from the saddle, lower its point onto a tent peg or a ring at
   * the gallop and carry it off.
   */
  HumanLanceCouch: IAutoMovieMotionHumanLanceCouch;
}
