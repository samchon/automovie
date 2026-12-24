import type { IAutoMovieMotionManner } from "../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanBaseball } from "../authoring/IAutoMovieMotionHumanBaseball";
import type { IAutoMovieMotionHumanGesture } from "../authoring/IAutoMovieMotionHumanGesture";
import type { IAutoMovieMotionHumanLook } from "../authoring/IAutoMovieMotionHumanLook";
import type { IAutoMovieMotionHumanBrace } from "../balance/IAutoMovieMotionHumanBrace";
import type { IAutoMovieMotionHumanPerturb } from "../balance/IAutoMovieMotionHumanPerturb";
import type { IAutoMovieMotionHumanArmWrestle } from "../body/IAutoMovieMotionHumanArmWrestle";
import type { IAutoMovieMotionHumanRelease } from "../custody/IAutoMovieMotionHumanRelease";
import type { IAutoMovieMotionHumanFootStrike } from "../foot/IAutoMovieMotionHumanFootStrike";
import type { IAutoMovieMotionHumanStep } from "../foot/IAutoMovieMotionHumanStep";
import type { IAutoMovieMotionHumanHandToFace } from "../hand/IAutoMovieMotionHumanHandToFace";
import type { IAutoMovieMotionHumanSupport } from "../support/IAutoMovieMotionHumanSupport";
import type { IAutoMovieMotionHumanAthletics } from "../templates/activity/IAutoMovieMotionHumanAthletics";
import type { IAutoMovieMotionHumanBallSport } from "../templates/activity/IAutoMovieMotionHumanBallSport";
import type { IAutoMovieMotionHumanCloseStrike } from "../templates/activity/IAutoMovieMotionHumanCloseStrike";
import type { IAutoMovieMotionHumanExercise } from "../templates/activity/IAutoMovieMotionHumanExercise";
import type { IAutoMovieMotionHumanGymnastics } from "../templates/activity/IAutoMovieMotionHumanGymnastics";
import type { IAutoMovieMotionHumanKick } from "../templates/activity/IAutoMovieMotionHumanKick";
import type { IAutoMovieMotionHumanKickBall } from "../templates/activity/IAutoMovieMotionHumanKickBall";
import type { IAutoMovieMotionHumanMartialArt } from "../templates/activity/IAutoMovieMotionHumanMartialArt";
import type { IAutoMovieMotionHumanPunch } from "../templates/activity/IAutoMovieMotionHumanPunch";
import type { IAutoMovieMotionHumanRacket } from "../templates/activity/IAutoMovieMotionHumanRacket";
import type { IAutoMovieMotionHumanStretch } from "../templates/activity/IAutoMovieMotionHumanStretch";
import type { IAutoMovieMotionHumanSwim } from "../templates/activity/IAutoMovieMotionHumanSwim";
import type { IAutoMovieMotionHumanThrowObjectParams } from "../templates/activity/IAutoMovieMotionHumanThrowObjectParams";
import type { IAutoMovieMotionHumanDress } from "../templates/everyday/IAutoMovieMotionHumanDress";
import type { IAutoMovieMotionHumanRest } from "../templates/everyday/IAutoMovieMotionHumanRest";
import type { IAutoMovieMotionHumanWipe } from "../templates/everyday/IAutoMovieMotionHumanWipe";
import type { IAutoMovieMotionHumanDance } from "../templates/expression/IAutoMovieMotionHumanDance";
import type { IAutoMovieMotionHumanFlinch } from "../templates/expression/IAutoMovieMotionHumanFlinch";
import type { IAutoMovieMotionHumanStagger } from "../templates/expression/IAutoMovieMotionHumanStagger";
import type { IAutoMovieMotionHumanBend } from "../templates/interaction/IAutoMovieMotionHumanBend";
import type { IAutoMovieMotionHumanCarry } from "../templates/interaction/IAutoMovieMotionHumanCarry";
import type { IAutoMovieMotionHumanCatchObject } from "../templates/interaction/IAutoMovieMotionHumanCatchObject";
import type { IAutoMovieMotionHumanChiSau } from "../templates/interaction/IAutoMovieMotionHumanChiSau";
import type { IAutoMovieMotionHumanClinch } from "../templates/interaction/IAutoMovieMotionHumanClinch";
import type { IAutoMovieMotionHumanCrouch } from "../templates/interaction/IAutoMovieMotionHumanCrouch";
import type { IAutoMovieMotionHumanDefend } from "../templates/interaction/IAutoMovieMotionHumanDefend";
import type { IAutoMovieMotionHumanGetUp } from "../templates/interaction/IAutoMovieMotionHumanGetUp";
import type { IAutoMovieMotionHumanGive } from "../templates/interaction/IAutoMovieMotionHumanGive";
import type { IAutoMovieMotionHumanGuard } from "../templates/interaction/IAutoMovieMotionHumanGuard";
import type { IAutoMovieMotionHumanHandoverAction } from "../templates/interaction/IAutoMovieMotionHumanHandoverAction";
import type { IAutoMovieMotionHumanHandshake } from "../templates/interaction/IAutoMovieMotionHumanHandshake";
import type { IAutoMovieMotionHumanHighFive } from "../templates/interaction/IAutoMovieMotionHumanHighFive";
import type { IAutoMovieMotionHumanKiss } from "../templates/interaction/IAutoMovieMotionHumanKiss";
import type { IAutoMovieMotionHumanKnee } from "../templates/interaction/IAutoMovieMotionHumanKnee";
import type { IAutoMovieMotionHumanKnockdown } from "../templates/interaction/IAutoMovieMotionHumanKnockdown";
import type { IAutoMovieMotionHumanLieDown } from "../templates/interaction/IAutoMovieMotionHumanLieDown";
import type { IAutoMovieMotionHumanOperate } from "../templates/interaction/IAutoMovieMotionHumanOperate";
import type { IAutoMovieMotionHumanPickUp } from "../templates/interaction/IAutoMovieMotionHumanPickUp";
import type { IAutoMovieMotionHumanPushPull } from "../templates/interaction/IAutoMovieMotionHumanPushPull";
import type { IAutoMovieMotionHumanPutDown } from "../templates/interaction/IAutoMovieMotionHumanPutDown";
import type { IAutoMovieMotionHumanReceive } from "../templates/interaction/IAutoMovieMotionHumanReceive";
import type { IAutoMovieMotionHumanSelfAction } from "../templates/interaction/IAutoMovieMotionHumanSelfAction";
import type { IAutoMovieMotionHumanShift } from "../templates/interaction/IAutoMovieMotionHumanShift";
import type { IAutoMovieMotionHumanTouch } from "../templates/interaction/IAutoMovieMotionHumanTouch";
import type { IAutoMovieMotionHumanTypeText } from "../templates/interaction/IAutoMovieMotionHumanTypeText";
import type { IAutoMovieMotionHumanUseTool } from "../templates/interaction/IAutoMovieMotionHumanUseTool";
import type { IAutoMovieMotionHumanApproach } from "../templates/locomotion/IAutoMovieMotionHumanApproach";
import type { IAutoMovieMotionHumanClimbLadder } from "../templates/locomotion/IAutoMovieMotionHumanClimbLadder";
import type { IAutoMovieMotionHumanClimbStairs } from "../templates/locomotion/IAutoMovieMotionHumanClimbStairs";
import type { IAutoMovieMotionHumanCrawl } from "../templates/locomotion/IAutoMovieMotionHumanCrawl";
import type { IAutoMovieMotionHumanJump } from "../templates/locomotion/IAutoMovieMotionHumanJump";
import type { IAutoMovieMotionHumanKneel } from "../templates/locomotion/IAutoMovieMotionHumanKneel";
import type { IAutoMovieMotionHumanRise } from "../templates/locomotion/IAutoMovieMotionHumanRise";
import type { IAutoMovieMotionHumanRun } from "../templates/locomotion/IAutoMovieMotionHumanRun";
import type { IAutoMovieMotionHumanSit } from "../templates/locomotion/IAutoMovieMotionHumanSit";
import type { IAutoMovieMotionHumanStand } from "../templates/locomotion/IAutoMovieMotionHumanStand";
import type { IAutoMovieMotionHumanWalkParams } from "../templates/locomotion/IAutoMovieMotionHumanWalkParams";

/**
 * The parameters of every action by its name: the one table that types a
 * chain's `act(name, params)` and each vocabulary method, so a call names an
 * action and the type checker supplies and checks its parameters.
 *
 * Each member is the law's own `IParams`; nothing is restated here. Its keys
 * are exactly `AutoMovieMotionHumanActionName`: `AutoMovieMotionHumanChain.act` indexes it by
 * the name, so a name without a member, or a member without a name, fails to
 * compile.
 *
 * What only planning finds, such as an unreachable target, the law refuses as
 * its own type states.
 *
 * @todo Waits for the engine to compile a declaration by its contents and never
 *   by its name. Then an identifier and the declaration's own typed parameters
 *   replace this type.
 */
export interface IAutoMovieMotionHumanActionParams {
  /** Quiet standing. */
  stand: IAutoMovieMotionHumanStand.IParams;

  /** Walking to a floor point. */
  walk: IAutoMovieMotionHumanWalkParams;

  /** Running to a floor point. */
  run: IAutoMovieMotionHumanRun.IParams;

  /** Jumping to a floor point. */
  jump: IAutoMovieMotionHumanJump.IParams;

  /** Walking up to a target. */
  approach: IAutoMovieMotionHumanApproach.IParams;

  /** Looking at a target. */
  look: IAutoMovieMotionHumanLook.IParams;

  /** A communicative gesture. */
  gesture: IAutoMovieMotionHumanGesture.IParams;

  /** The hands at rest places. */
  rest: IAutoMovieMotionHumanRest.IParams;

  /** A punch. */
  punch: IAutoMovieMotionHumanPunch.IParams;

  /** A kick. */
  kick: IAutoMovieMotionHumanKick.IParams;

  /** The fighting guard. */
  guard: IAutoMovieMotionHumanGuard.IParams;

  /** Fighting-stance footwork. */
  step: IAutoMovieMotionHumanStep.IParams;

  /** A defence against one strike. */
  defend: IAutoMovieMotionHumanDefend.IParams;

  /** The protective startle. */
  flinch: IAutoMovieMotionHumanFlinch.IParams;

  /** Giving way to a contact. */
  give: IAutoMovieMotionHumanGive.IParams;

  /** A capture step after a push. */
  stagger: IAutoMovieMotionHumanStagger.IParams;

  /** Going down to lie supine. */
  knockdown: IAutoMovieMotionHumanKnockdown.IParams;

  /** Respond to the impulses on the body by their outcome. */
  perturb: IAutoMovieMotionHumanPerturb.IParams;

  /** A knee strike. */
  knee: IAutoMovieMotionHumanKnee.IParams;

  /** An elbow, a spinning elbow or backfist, or a headbutt. */
  closeStrike: IAutoMovieMotionHumanCloseStrike.IParams;

  /** A side, back, hook, crescent, axe kick, a stomp or a leg sweep. */
  footStrike: IAutoMovieMotionHumanFootStrike.IParams;

  /** Sitting down. */
  sit: IAutoMovieMotionHumanSit.IParams;

  /** Standing up from a seat. */
  rise: IAutoMovieMotionHumanRise.IParams;

  /** Edging along a seat. */
  shift: IAutoMovieMotionHumanShift.IParams;

  /** Bending to a low point. */
  bend: IAutoMovieMotionHumanBend.IParams;

  /** A handshake. */
  handshake: IAutoMovieMotionHumanHandshake.IParams;

  /** One seated role in a tabletop arm-wrestling contest. */
  armWrestle: IAutoMovieMotionHumanArmWrestle.IParams;

  /** Picking a prop up. */
  pickUp: IAutoMovieMotionHumanPickUp.IParams;

  /** Putting a prop down. */
  putDown: IAutoMovieMotionHumanPutDown.IParams;

  /** Handing a prop over. */
  handOver: IAutoMovieMotionHumanHandoverAction.IParams;

  /** Receiving a prop. */
  receive: IAutoMovieMotionHumanReceive.IParams;

  /** Stepping over an obstacle with swing times set by the template. */
  stepOver: Pick<IAutoMovieMotionHumanStep.IOver, "obstacle" | "lead" | "onto"> & {
    /** Scales the time of every crossing phase by the same factor. */
    manner?: IAutoMovieMotionManner;
  };

  /** Bracing for a force. */
  brace: IAutoMovieMotionHumanBrace.IParams;

  /** Typing a text. */
  typeText: IAutoMovieMotionHumanTypeText.IParams;

  /** A touch on a region. */
  touch: IAutoMovieMotionHumanTouch.IParams;

  /** A hand-to-face task. */
  handToFace: IAutoMovieMotionHumanHandToFace.IParams;

  /** A crouch or squat. */
  crouch: IAutoMovieMotionHumanCrouch.IParams;

  /** Kneeling. */
  kneel: IAutoMovieMotionHumanKneel.IParams;

  /** Climbing stairs. */
  climbStairs: IAutoMovieMotionHumanClimbStairs.IParams;

  /** Throwing an object. */
  throwObject: IAutoMovieMotionHumanThrowObjectParams;

  /** Catching an object. */
  catchObject: IAutoMovieMotionHumanCatchObject.IParams;

  /** Catching a real ball an anchored action launched. */
  stageCatch: IAutoMovieMotionHumanCatchObject.IStageParams;

  /** Letting go of a held prop. */
  release: IAutoMovieMotionHumanRelease.IParams;

  /** Operating a mechanism. */
  operate: IAutoMovieMotionHumanOperate.IParams;

  /** Lying down. */
  lieDown: IAutoMovieMotionHumanLieDown.IParams;

  /** Getting up from the floor. */
  getUp: IAutoMovieMotionHumanGetUp.IParams;

  /** Moving the body's weight across a sequence of supports. */
  support: IAutoMovieMotionHumanSupport.IParams | IAutoMovieMotionHumanSupport.ISided;

  /** Crawling. */
  crawl: IAutoMovieMotionHumanCrawl.IParams;

  /** Climbing a ladder. */
  climbLadder: IAutoMovieMotionHumanClimbLadder.IParams;

  /** A clinch grip. */
  clinch: IAutoMovieMotionHumanClinch.IParams;

  /** Kicking a ball. */
  kickBall: IAutoMovieMotionHumanKickBall.IParams;

  /** Working a tool. */
  useTool: IAutoMovieMotionHumanUseTool.IParams;

  /** Wiping a surface. */
  wipe: IAutoMovieMotionHumanWipe.IParams;

  /** Putting on a hat or glasses. */
  dress: IAutoMovieMotionHumanDress.IParams;

  /** Walking with a load. */
  carry: IAutoMovieMotionHumanCarry.IParams;

  /** Pushing, pulling or dragging a heavy load by its handles. */
  pushPull: IAutoMovieMotionHumanPushPull.IParams;

  /** A kiss. */
  kiss: IAutoMovieMotionHumanKiss.IParams;

  /** A high five. */
  highFive: IAutoMovieMotionHumanHighFive.IParams;

  /** A whole-body self action. */
  selfAction: IAutoMovieMotionHumanSelfAction.IParams;

  /** A bodyweight exercise. */
  exercise: IAutoMovieMotionHumanExercise.IParams;

  /** A static stretch. */
  stretch: IAutoMovieMotionHumanStretch.IParams;

  /** A dance step. */
  dance: IAutoMovieMotionHumanDance.IParams;

  /** The sprint start. */
  athletics: IAutoMovieMotionHumanAthletics.IParams;

  /** A handstand. */
  gymnastics: IAutoMovieMotionHumanGymnastics.IParams;

  /** A martial-art technique. */
  martialArt: IAutoMovieMotionHumanMartialArt.IParams;

  /** Wing chun's rolling chi sau with a partner. */
  chiSau: IAutoMovieMotionHumanChiSau.IParams;

  /** A team ball skill. */
  ballSport: IAutoMovieMotionHumanBallSport.IParams;

  /** A baseball position. */
  baseball: IAutoMovieMotionHumanBaseball.IParams;

  /** A racket or golf position. */
  racket: IAutoMovieMotionHumanRacket.IParams;

  /** Swimming. */
  swim: IAutoMovieMotionHumanSwim.IParams;
}
