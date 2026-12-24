import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGesture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCoSpeechTemplates as CoSpeech,
  AutoMovieMotionHumanGestureTemplates as Head,
  type AutoMovieMotionHumanGestureApplause as Applause,
  type AutoMovieMotionHumanGestureEmblem as Emblem,
  type AutoMovieMotionHumanGestureFeeling as Feeling,
  type AutoMovieMotionHumanGestureGreeting as Greeting,
  AutoMovieMotionHumanGestureRestless as Restless,
  AutoMovieMotionHumanFace as Face,
  type AutoMovieMotionHumanReaction as Reaction,
  type AutoMovieMotionHumanSeatedTransitions as Seated,
  type AutoMovieMotionHumanStandingTransitions as Standing,
} from "@automovie/motions";

/** The seconds most of these gestures take to come up, stay and go. */
const EASY = { approach: 0.35, hold: 0.35, retract: 0.35 } as const;

/** The seconds of a gesture that comes up quicker. */
const QUICK = { approach: 0.3, hold: 0.35, retract: 0.3 } as const;

function fistTo(side: AutoMovieHumanSide, region: AutoMovieHumanoidRegion): IAutoMovieMotionHumanEffectorGoal {
  return { effector: { type: "hand", side, surface: "fist" }, target: { type: "site", site: region } };
}

function palmBefore(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: { type: "site", site: "face" },
      x: { shares: { hand: side === "left" ? 0.5 : -0.5 } },
      y: { shares: { forearmRadius: 1, hand: 0.5 } },
      facing: { z: { x: 0, y: 0, z: -1 }, y: { x: 0, y: 1, z: 0 } },
    },
    align: "contact",
    track: "live",
  };
}

/**
 * The inputs scenes give the gesture templates. A scene spreads one and changes
 * the hand, the count or the hold. The template states where the hands go.
 *
 * The seconds are staging choices, short enough to stand between two actions.
 * No entry moves the face, which a scene may do itself.
 */
export const SCENE_GESTURES = {
  wave: { ...EASY, form: "shoulder", sides: ["right"], repeat: { count: 3, cycle: 0.32 } },
  beckon: {
    ...QUICK, form: "palmUpAllFingers", side: "right", repeat: { count: 2, cycle: 0.32 },
    curl: [55, 60, 30], wristDegrees: 15,
  },
  bow: { degrees: 30, arms: "sides", approach: 0.4, hold: 0.35, retract: 0.45 },
  raiseHand: { ...EASY, side: "right", form: "classroom" },
  stopPalm: { ...EASY, side: "right" },
  nod: { ...Head.NODS.affirmative, hold: 0.35 },
  shakeHead: { ...Head.HEAD_SHAKES.plain, side: "right", hold: 0.35 },
  chinLift: { ...Head.CHIN_LIFTS.greeting, hold: 0.35 },
  clap: { ...QUICK, form: "low", striking: "right", repeat: { count: 4, cycle: 0.3 } },
  rubHands: { ...QUICK, form: "chest", over: "right", slide: 0.03, repeat: { count: 1, cycle: 0.3 } },
  cheer: { ...EASY, count: 1, drop: 0.18, drive: 0.17 },
  fistPump: { ...QUICK, side: "right", repeat: { count: 1, cycle: 0.35 } },

  /** A raised fist shaken at somebody. */
  shakenFist: { ...EASY, side: "right", repeat: { count: 3, cycle: 0.32 } },
  shrug: { approach: 0.3, hold: 0.35, retract: 0.35, form: "full", raiseDegrees: 12 },
  palmsUp: { ...EASY, sides: ["left", "right"] },
  squareShoulders: {
    ...QUICK, openDegrees: 8, drawDegrees: 8, liftDegrees: 3, chinDegrees: 4, fists: false,
  },
  prayer: { ...EASY, form: "sternum" },

  /** With `gestureThumbsUp`, `gestureThumbsDown` or `gestureOkSign`. */
  sign: { ...EASY, sides: ["right"] },
  victorySign: { ...EASY, sides: ["right"], place: "chest", palmFacing: "out" },
  crossFingers: { ...EASY, sides: ["right"], staging: "hopeful" },
  snapFingers: {
    ...EASY, side: "right", count: 1, press: 0.18, snap: 0.05, reload: 0.2, flickDegrees: 18,
  },
  airQuotes: { ...CoSpeech.AIR_QUOTES, approach: 0.35 },

  /** One finger more at a time, up to three. */
  enumerate: {
    approach: 0.35, retract: 0.35, side: "right", form: "extend", order: "indexFirst",
    count: 3, move: 0.25, rest: 0.65,
  },

  /** One roll of the neck, and one of the shoulders. */
  neckRoll: Restless.STRETCHES.neckRoll,
  shoulderRoll: { ...Restless.STRETCHES.shoulderRoll, repeat: { ...Restless.STRETCHES.shoulderRoll.repeat, count: 1 } },

  /** With `checkWatch`, on the left wrist. */
  watch: { ...Face.WATCH_READS.neutral, wears: "left", approach: 0.45, recover: 0.45 },

  /** With `flinch` or `startle`: both fists come to the cheeks. */
  flinch: {
    rise: 0.2, recover: 0.4, lean: 15, shift: 0.08, duck: 12,
    left: fistTo("left", "cheekLeft"), right: fistTo("right", "cheekRight"),
  },

  /** With `flinch` or `startle`: both palms come up before the face, as a fighter covers. */
  cover: {
    rise: 0.2, recover: 0.4, lean: 11.25, shift: 0.03, duck: 15,
    left: palmBefore("left"), right: palmBefore("right"),
  },

  /** With `give` or the action it names; the scene states what pushes or strikes. */
  trunkGives: { rise: 0.12, hold: 0.15, recover: 0.45, lean: 11.25, shift: 0.05 },
  headGives: { rise: 0.12, hold: 0.15, recover: 0.45, yaw: 45, roll: 8 },

  /** With `rise`, from a seat as high as the back of the knee. */
  rise: { seatOff: 0.9, standing: 1.7, seconds: 2 },

  /** With `kneelBriefly`: down on the right knee. */
  oneKnee: {
    kind: "one", knee: "right", step: 0.5, lower: 0.5, settle: 0.5, hands: 0.5, hold: 1,
    posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
  },

  /** Where a phone is held before the breast to be read, its screen toward the eyes. */
  phoneRead: {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: -0.5 } },
    y: { shares: { upperArm: -0.15 } },
    z: { shares: { forearm: 0.9 } },
    facing: { y: { x: 0, y: 0, z: -1 }, z: { x: 0, y: 1, z: 0 } },
  },

  /** With `gesture`; the scene states the target. */
  point: { ...EASY, kind: "point", side: "right" },

  /** With `gesture`. */
  touchFace: { ...EASY, kind: "touchFace", side: "right", region: "forehead" },
} as const satisfies {
  wave: Greeting.IWave;
  beckon: Greeting.IBeckon;
  bow: Greeting.IBow;
  raiseHand: Greeting.IRaiseHand;
  stopPalm: Greeting.IStopPalm;
  nod: Head.INod;
  shakeHead: Head.IShakeHead;
  chinLift: Head.IChinLift;
  clap: Applause.IClap;
  rubHands: Applause.IRubHands;
  cheer: Applause.ICheer;
  fistPump: Applause.IFistPump;
  shakenFist: Applause.IFistPump;
  shrug: Feeling.IShrug;
  palmsUp: Feeling.IPalmsUp;
  squareShoulders: Feeling.ISquare;
  prayer: Feeling.IPrayer;
  sign: Emblem.ISign;
  victorySign: Emblem.IVictory;
  crossFingers: Emblem.ICrossFingers;
  snapFingers: Restless.ISnap;
  airQuotes: CoSpeech.IAirQuotes;
  enumerate: CoSpeech.IEnumerate;
  neckRoll: Restless.IStretch;
  shoulderRoll: Restless.IStretch;
  watch: Face.IReadWatch;
  flinch: Reaction.IStartle;
  cover: Reaction.IStartle;
  trunkGives: Omit<Reaction.ITrunk, "target">;
  headGives: Omit<Reaction.IHead, "target">;
  rise: Seated.IRise;
  oneKnee: Parameters<typeof Standing.kneelBriefly>[0];
  phoneRead: IAutoMovieMotionFrameTarget;
  point: Omit<IAutoMovieMotionHumanGesture.IPoint, "target">;
  touchFace: IAutoMovieMotionHumanGesture.ITouchFace;
};
