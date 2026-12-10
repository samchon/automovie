import type {
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanStageProp,
  IAutoMovieRigidTransform,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";
import * as Motions from "@automovie/motions";
import {
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFencing,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanMartialArt,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRest,
  AutoMovieMotionHumanSport,
  AutoMovieMotionHumanThrowing,
  AutoMovieMotionHumanTouch,
  AutoMovieMotionHumanWorkout,
} from "@automovie/motions";

import { MISSING_COMMANDS } from "./MISSING_COMMANDS";
import { pour } from "../../../../packages/motions/src/internal/action-preparation/pour";
import { bindPartner } from "../../../../packages/motions/src/internal/apparel/bindPartner";
import { coatPartner } from "../../../../packages/motions/src/internal/apparel/coatPartner";
import { dressPartner } from "../../../../packages/motions/src/internal/apparel/dressPartner";
import { presentHand } from "../../../../packages/motions/src/internal/apparel/presentHand";
import { slipRing } from "../../../../packages/motions/src/internal/apparel/slipRing";
import { tipHat } from "../../../../packages/motions/src/internal/apparel/tipHat";
import { HUMAN_STANCE_THINKING } from "../../../../packages/motions/src/internal/ground-contact/posture-presets/HUMAN_STANCE_THINKING";
import { checkWatch } from "../../../../packages/motions/src/internal/face-gestures/checkWatch";
import { prepareRubEyes } from "../../../../packages/motions/src/internal/face-gestures/prepareRubEyes";
import { logRoll } from "../../../../packages/motions/src/internal/floor/logRoll";
import { turnOver } from "../../../../packages/motions/src/internal/floor/turnOver";
import { carryHang } from "../../../../packages/motions/src/internal/prop-custody/carryHang";
import { regrasp } from "../../../../packages/motions/src/internal/prop-custody/regrasp";
import { hug } from "../../../../packages/motions/src/internal/coupled-choreography/hug";
import { HumanAidWalk } from "../../../../packages/motions/src/internal/mobility-aids/support-steps/HumanAidWalk";
import { assistedTransferMutual } from "../../../../packages/motions/src/internal/assisted-transitions/assistedTransferMutual";
import { prepareAssistedTransferRole } from "../../../../packages/motions/src/internal/assisted-transitions/prepareAssistedTransferRole";
import { humanCarriedBorne } from "../../../../packages/motions/src/internal/assisted-transitions/humanCarriedBorne";
import { humanCarriedBearing } from "../../../../packages/motions/src/internal/assisted-transitions/humanCarriedBearing";
import { HumanBikeTransfer } from "../../../../packages/motions/src/internal/bicycle-transfers/HumanBikeTransfer";
import { prepareMobilityPlan } from "../../../../packages/motions/src/internal/door-traversal/scene-mobility/prepareMobilityPlan";
import { humanCoupledGrappling } from "../../../../packages/motions/src/internal/coupled-choreography/humanCoupledGrappling";
import { humanCoupledCarry } from "../../../../packages/motions/src/internal/coupled-choreography/humanCoupledCarry";
import { humanCoupledHelpUp } from "../../../../packages/motions/src/internal/coupled-choreography/humanCoupledHelpUp";
import { humanCoupledSupportWalk } from "../../../../packages/motions/src/internal/coupled-choreography/humanCoupledSupportWalk";
import { HumanHoldHandles } from "../../../../packages/motions/src/internal/assisted-transitions/HumanHoldHandles";
import { humanSocialWhisper } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialWhisper";
import { humanSocialCheekKiss } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialCheekKiss";
import { humanSocialForeheadKiss } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialForeheadKiss";
import { humanSocialShoulderPat } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialShoulderPat";
import { humanSocialComfort } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialComfort";
import { humanSocialFistBump } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialFistBump";
import { humanSocialLowFive } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialLowFive";
import { humanSocialPinkyPromise } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialPinkyPromise";
import { humanSocialFirmPress } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialFirmPress";
import { humanSocialFlickOff } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialFlickOff";
import { humanSocialBump } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialBump";
import { humanSocialToast } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialToast";
import { humanSocialToastOfFour } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialToastOfFour";
import { humanSocialRockPaperScissors } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialRockPaperScissors";
import { humanSocialArmWrestle } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialArmWrestle";
import { humanSocialThumbWrestle } from "../../../../packages/motions/src/internal/coupled-choreography/humanSocialThumbWrestle";
import { HumanStageProp } from "../../../../packages/motions/src/internal/motion-vocabulary/choreography/HumanStageProp";
import { humanTravelLeafOpenDoor } from "../../../../packages/motions/src/internal/door-traversal/humanTravelLeafOpenDoor";
import { shoulderClasp } from "../../../../packages/motions/src/internal/coupled-choreography/shoulderClasp";
import { HUMAN_GESTURE_EMBLEM_AIR_QUOTES } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_AIR_QUOTES";
import { HUMAN_GESTURE_EMBLEM_COME_HERE } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COME_HERE";
import { HUMAN_GESTURE_EMBLEM_COUNT_FIVE } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_FIVE";
import { HUMAN_GESTURE_EMBLEM_COUNT_FOUR } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_FOUR";
import { HUMAN_GESTURE_EMBLEM_COUNT_ONE } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_ONE";
import { HUMAN_GESTURE_EMBLEM_COUNT_THREE } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_THREE";
import { HUMAN_GESTURE_EMBLEM_COUNT_TWO } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_COUNT_TWO";
import { HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS";
import { HUMAN_GESTURE_EMBLEM_DONT_KNOW } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_DONT_KNOW";
import { HUMAN_GESTURE_EMBLEM_FINGER_SNAP } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_FINGER_SNAP";
import { HUMAN_GESTURE_EMBLEM_HALT } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_HALT";
import { HUMAN_GESTURE_EMBLEM_HANDS_UP } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_HANDS_UP";
import { HUMAN_GESTURE_EMBLEM_OK_SIGN } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_OK_SIGN";
import { HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER";
import { HUMAN_GESTURE_EMBLEM_SHAKE_FIST } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_SHAKE_FIST";
import { HUMAN_GESTURE_EMBLEM_THUMBS_DOWN } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_THUMBS_DOWN";
import { HUMAN_GESTURE_EMBLEM_THUMBS_UP } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_THUMBS_UP";
import { HUMAN_GESTURE_EMBLEM_VICTORY_SIGN } from "../../../../packages/motions/src/internal/gesture-vocabulary/emblems/HUMAN_GESTURE_EMBLEM_VICTORY_SIGN";
import { HUMAN_TOUCH_EMBLEM_BLOWN_KISS } from "../../../../packages/motions/src/internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_BLOWN_KISS";
import { HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND } from "../../../../packages/motions/src/internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND";
import { HUMAN_TOUCH_EMBLEM_HAND_ON_HEART } from "../../../../packages/motions/src/internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_HAND_ON_HEART";
import { prepareSurfaceSwim } from "../../../../packages/motions/src/internal/surface-swim/prepareSurfaceSwim";

/** Package-defined templates available to the website's serialized action IDs. */
export namespace MotionInventory {
  export interface ISource {
    expression: string;
    public: boolean;
    fixed?: object;
    playing?: string;
  }

  /**
   * One bound name.
   *
   * @template N The name.
   * @template V The inputs a scene writes for it: the template's own, with any
   *   fixed inputs optional.
   */
  export interface IBinding<N extends string = string, V extends object = object> {
    name: N;
    family: string;
    source: ISource;
    bind(params: V, anchor?: string): IAutoMovieMotionHumanPlaying;
  }

  /**
   * A template's inputs with the ones a variant fixes made optional, so a
   * scene still owes every other input the template requires.
   *
   * Of a union of inputs, only the members the fixed values match remain, so
   * a fixed kind owes that kind's inputs.
   *
   * @template P The template's inputs.
   * @template F The fixed inputs.
   */
  type FixedParams<P, F> = P extends object
    ? F extends Partial<P>
      ? Omit<P, keyof F> & Partial<Pick<P, Extract<keyof F, keyof P>>>
      : never
    : never;

  type RequiredParameter = readonly [
    field: string,
    accepts: (value: unknown) => boolean,
  ];

  const requiredParameters: ReadonlyMap<string, readonly RequiredParameter[]> =
    new Map<string, readonly RequiredParameter[]>([
      [
        "closeStrike",
        [
          ["at", target],
          [
            "technique",
            oneOf<IAutoMovieMotionHumanCloseStrike.Technique>(
              "horizontalElbow",
              "risingElbow",
              "descendingElbow",
              "spinningElbow",
              "spinningBackfist",
              "headbutt",
            ),
          ],
        ],
      ],
      [
        "footStrike",
        [
          ["at", target],
          [
            "technique",
            oneOf<IAutoMovieMotionHumanFootStrike.Technique>(
              "side",
              "back",
              "hook",
              "crescent",
              "axe",
              "stomp",
              "sweep",
            ),
          ],
        ],
      ],
      ["crabWalk", [["to", vector]]],
      ["kiss", [["region", isString], ["partner", isString]]],
      ["pour", [["timing", pourTiming]]],
      [
        "stageProp",
        [
          [
            "beat",
            oneOf<IAutoMovieMotionHumanStageProp["beat"]>(
              "figureEight",
              "overheadCircle",
              "block",
              "yield",
              "boss",
              "rim",
              "offset",
              "linked",
            ),
          ],
          ["prop", isString],
        ],
      ],
      [
        "assistedTransferBody",
        [
          ["from", seat],
          ["to", seat],
          ["clasp", vector],
          ["role", oneOf("helper", "helped")],
          ["partner", isString],
        ],
      ],
    ]);

  function action<P extends object, const N extends string = string>(
    family: string,
    name: N,
    template: IAutoMovieMotionHumanTemplate<P>,
    expression: string,
    fixed?: undefined,
    playing?: (params: P) => IAutoMovieMotionHumanPlaying<P>,
    playingExpression?: string,
  ): IBinding<N, P>;
  // `const F` keeps a fixed literal's values, such as `{ kind: "dig" }`: a
  // widened `{ kind: string }` fails `Partial<P>`, and inference then falls
  // back to the constraint, which leaves every input optional.
  function action<
    P extends object,
    const F extends Partial<P>,
    const N extends string = string,
  >(
    family: string,
    name: N,
    template: IAutoMovieMotionHumanTemplate<P>,
    expression: string,
    fixed: F,
  ): IBinding<N, FixedParams<P, F>>;
  function action<P extends object>(
    family: string,
    name: string,
    template: IAutoMovieMotionHumanTemplate<P>,
    expression: string,
    fixed?: Partial<P>,
    playing?: (params: P) => IAutoMovieMotionHumanPlaying<P>,
    playingExpression?: string,
  ): IBinding {
    const required: readonly RequiredParameter[] | undefined =
      requiredParameters.get(name);
    return {
      name,
      family,
      source: {
        expression,
        public: expression.split(".")[0]! in Motions,
        ...(fixed === undefined ? {} : { fixed }),
        ...(playingExpression === undefined ? {} : { playing: playingExpression }),
      },
      bind(params: object, anchor?: string): IAutoMovieMotionHumanPlaying {
        const input: Record<string, unknown> = (
          fixed === undefined ? params : { ...params, ...fixed }
        ) as Record<string, unknown>;
        if (required !== undefined)
          for (const [field, accepts] of required)
            if (!accepts(input[field]))
              throw new Error(
                `The ${name} action needs a valid ${field} parameter`,
              );
        const bound: P = input as P;
        return {
          ...(playing === undefined
            ? { template, params: bound }
            : playing(bound)),
          name,
          ...(anchor === undefined ? {} : { anchor }),
        } as unknown as IAutoMovieMotionHumanPlaying;
      },
    };
  }

  function oneOf<T extends string>(...values: T[]): (value: unknown) => boolean {
    const allowed: readonly string[] = values;
    return (value: unknown): boolean =>
      typeof value === "string" && allowed.includes(value);
  }

  function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  function isString(value: unknown): boolean {
    return typeof value === "string";
  }

  function vector(value: unknown): boolean {
    return (
      record(value) &&
      typeof value.x === "number" &&
      typeof value.y === "number" &&
      typeof value.z === "number"
    );
  }

  function target(value: unknown): boolean {
    if (!record(value)) return false;
    switch (value.kind) {
      case "person":
        return isString(value.subject) && isString(value.region);
      case "self":
        return isString(value.region);
      case "prop":
        return isString(value.subject) && isString(value.point);
      case "point":
        return (
          vector(value.at) &&
          (value.frame === "world" ||
            value.frame === "performer" ||
            value.frame === "stature")
        );
      case "none":
        return true;
      default:
        return false;
    }
  }

  function seat(value: unknown): boolean {
    return record(value) && isString(value.prop) && isString(value.point);
  }

  function pourTiming(value: unknown): boolean {
    return (
      record(value) &&
      typeof value.approach === "number" &&
      typeof value.tip === "number" &&
      typeof value.flow === "number" &&
      typeof value.right === "number" &&
      typeof value.retreat === "number"
    );
  }

  /** A public action template, whatever its parameters. */
  type Template = IAutoMovieMotionHumanTemplate<never>;

  /** The members of a public owner that are action templates. */
  type TemplateMember<O> = {
    [K in keyof O]: O[K] extends Template ? K : never;
  }[keyof O] &
    string;

  type Exports = typeof Motions;

  /** The public owners that declare at least one action template. */
  export type TemplateOwner = {
    [K in keyof Exports]: K extends `AutoMovieMotionHuman${string}`
      ? [TemplateMember<Exports[K]>] extends [never]
        ? never
        : K
      : never;
  }[keyof Exports];

  /**
   * The gallery name of every public action template, by owner and member.
   *
   * It satisfies a shape derived from the package's exports, so a name for a
   * template the package no longer exports fails the type check. A public
   * template it does not name yet fails `MotionInventory.test.ts` against
   * `IPublicNamesComplete`, in CI's test build, so a template exported but
   * not yet committed in a shared checkout breaks no other package's build. A
   * member name is the gallery name, except where several public owners
   * declare it; there each owner prefixes it.
   */
  export const PUBLIC_NAMES = {
    AutoMovieMotionHumanAerial: {
      canopyDescent: "canopyDescent",
      jump: "aerialJump",
      salto: "salto",
      land: "land",
    },
    AutoMovieMotionHumanAffordance: {
      operate: "operate",
    },
    AutoMovieMotionHumanApparatus: {
      hold: "apparatusHold",
      swing: "swing",
      trampolineBounce: "trampolineBounce",
      ropeSwing: "ropeSwing",
      ropeTraverse: "ropeTraverse",
      monkeyTraverse: "monkeyTraverse",
    },
    AutoMovieMotionHumanAquatic: {
      surfaceInPlace: "surfaceInPlace",
      treadWater: "treadWater",
      floating: "floating",
    },
    AutoMovieMotionHumanBalanceWalk: {
      lineWalk: "lineWalk",
    },
    AutoMovieMotionHumanBar: {
      pullUp: "pullUp",
      hangingKneeRaise: "hangingKneeRaise",
      dip: "dip",
      supportedKneeRaise: "supportedKneeRaise",
    },
    AutoMovieMotionHumanCar: {
      getIn: "getIn",
    },
    AutoMovieMotionHumanCarrier: {
      supportTransfer: "carrierSupportTransfer",
      pushCart: "pushCart",
      push: "push",
    },
    AutoMovieMotionHumanCarrying: {
      carryBox: "carryBox",
      carryTray: "carryTray",
      carry: "carry",
    },
    AutoMovieMotionHumanCourt: {
      chestPass: "chestPass",
      stageCatch: "stageCatch",
      highHandContest: "highHandContest",
    },
    AutoMovieMotionHumanDarts: {
      throwDart: "throwDart",
    },
    AutoMovieMotionHumanDressing: {
      fasten: "dressingFasten",
      separatingZip: "separatingZip",
    },
    AutoMovieMotionHumanDrill: {
      drill: "drillDrill",
    },
    AutoMovieMotionHumanEveryday: {
      leanOn: "leanOn",
      brace: "brace",
      kneel: "kneel",
      pointAt: "pointAt",
      gesture: "gesture",
      sit: "everydaySit",
      typeText: "typeText",
      swipeTouchscreen: "swipeTouchscreen",
      stand: "stand",
      headTilt: "headTilt",
      look: "look",
      shiftStandingWeight: "shiftStandingWeight",
      crouch: "crouch",
    },
    AutoMovieMotionHumanExchange: {
      handOver: "handOver",
      receive: "receive",
      handshake: "handshake",
    },
    AutoMovieMotionHumanExpression: {
      selfAction: "selfAction",
      laugh: "laugh",
      cry: "cry",
      vocalize: "vocalize",
      painClutch: "painClutch",
    },
    AutoMovieMotionHumanExpressive: {
      fingerspell: "fingerspell",
      mimeWall: "mimeWall",
      coinVanishReveal: "coinVanishReveal",
    },
    AutoMovieMotionHumanFace: {
      handToFace: "handToFace",
    },
    AutoMovieMotionHumanFingerActs: {
      text: "text",
      turnPage: "turnPage",
      dealCard: "dealCard",
      countMoney: "countMoney",
    },
    AutoMovieMotionHumanFencing: {
      guard: "fencingGuard",
      cut: "fencingCut",
      thrust: "thrust",
    },
    AutoMovieMotionHumanFirearm: {
      draw: "draw",
      holster: "holster",
      present: "present",
      fire: "fire",
      surrender: "surrender",
    },
    AutoMovieMotionHumanFloor: {
      crawlDown: "crawlDown",
      crawl: "crawl",
      bearCrawl: "bearCrawl",
      inchworm: "inchworm",
      lieDown: "lieDown",
      lieStill: "lieStill",
      sitOnFloor: "sitOnFloor",
      sitCrossLegged: "sitCrossLegged",
      sitSideways: "sitSideways",
      forwardRoll: "forwardRoll",
      backwardRoll: "backwardRoll",
      getUp: "getUp",
      roll: "roll",
      crabWalk: "crabWalk",
      lieOnSurface: "lieOnSurface",
    },
    AutoMovieMotionHumanGait: {
      stroll: "stroll",
      hurry: "hurry",
      trudge: "trudge",
      swagger: "swagger",
      jog: "jog",
      sprint: "sprint",
      run: "run",
      approach: "approach",
      follow: "follow",
      escort: "escort",
      confront: "confront",
      walk: "walk",
    },
    AutoMovieMotionHumanGrappling: {
      clinch: "clinch",
      headlock: "headlock",
      restrain: "restrain",
      grab: "grab",
      choke: "choke",
      hairPull: "hairPull",
    },
    AutoMovieMotionHumanHandling: {
      pickUp: "pickUp",
      takeFromCarrier: "takeFromCarrier",
      putDown: "putDown",
      fasten: "handlingFasten",
      play: "play",
      harp: "harp",
      bring: "bring",
      putDownAperture: "putDownAperture",
      drawFromCarrier: "drawFromCarrier",
    },
    AutoMovieMotionHumanHeldTool: {
      write: "write",
      workHeld: "workHeld",
    },
    AutoMovieMotionHumanHostage: {
      disarm: "disarm",
      yieldWeapon: "yieldWeapon",
      hold: "hostageHold",
      held: "held",
    },
    AutoMovieMotionHumanHousehold: {
      loadLaundry: "loadLaundry",
      washDish: "washDish",
      chopOnBoard: "chopOnBoard",
      takeMedicine: "takeMedicine",
      useInhaler: "useInhaler",
      dropObject: "dropObject",
    },
    AutoMovieMotionHumanJuggling: {
      juggle: "juggle",
    },
    AutoMovieMotionHumanJumping: {
      jump: "jumpingJump",
    },
    AutoMovieMotionHumanLadderTreeClimb: {
      dropFromBranch: "dropFromBranch",
      climbLadderAccess: "climbLadderAccess",
      climbLadder: "climbLadder",
      climbTree: "climbTree",
    },
    AutoMovieMotionHumanLedge: {
      hang: "hang",
      shimmy: "shimmy",
      mantle: "mantle",
      climbUp: "climbUp",
      dropDown: "dropDown",
    },
    AutoMovieMotionHumanLocomotion: {
      travel: "travel",
      navigate: "navigate",
      turnInPlace: "turnInPlace",
      sideShuffle: "sideShuffle",
      crouchWalk: "crouchWalk",
      routeWithStop: "routeWithStop",
    },
    AutoMovieMotionHumanMartialArt: {
      martialArt: "martialArt",
    },
    AutoMovieMotionHumanMat: {
      pushUp: "pushUp",
      sidePlank: "sidePlank",
      plank: "plank",
      mountainClimber: "mountainClimber",
      crunch: "crunch",
      sitUp: "sitUp",
      bicycleCrunch: "bicycleCrunch",
      lyingLegRaise: "lyingLegRaise",
      gluteBridge: "gluteBridge",
      russianTwist: "russianTwist",
      birdDog: "birdDog",
    },
    AutoMovieMotionHumanMelee: {
      clubSwing: "clubSwing",
      clubStrike: "clubStrike",
      knifeSlash: "knifeSlash",
      knifeBackslash: "knifeBackslash",
      knifeStab: "knifeStab",
    },
    AutoMovieMotionHumanMovingSupport: {
      supportTransfer: "movingSupportSupportTransfer",
      ride: "ride",
    },
    AutoMovieMotionHumanMusic: {
      conduct: "conduct",
      bowViolin: "bowViolin",
    },
    AutoMovieMotionHumanPercussion: {
      cymbalStrike: "cymbalStrike",
      sideDrumStrike: "sideDrumStrike",
    },
    AutoMovieMotionHumanPlay: {
      rockPaperScissors: "rockPaperScissors",
    },
    AutoMovieMotionHumanPropActs: {
      release: "release",
      pushPull: "pushPull",
    },
    AutoMovieMotionHumanReaction: {
      balanceRecovery: "balanceRecovery",
      knockdown: "knockdown",
      flinch: "flinch",
      perturb: "perturb",
      give: "give",
      slapped: "slapped",
      grabbed: "grabbed",
      pushed: "pushed",
      leanBack: "leanBack",
      struggle: "struggle",
      startle: "startle",
      wince: "wince",
      duck: "duck",
      diveForCover: "diveForCover",
      dodge: "dodge",
    },
    AutoMovieMotionHumanRest: {
      rest: "rest",
    },
    AutoMovieMotionHumanSeatedTransitions: {
      sit: "seatedTransitionsSit",
      sitCarried: "sitCarried",
      rise: "rise",
      shift: "shift",
      crossAnkleOverKnee: "crossAnkleOverKnee",
      seatedHeelBounce: "seatedHeelBounce",
    },
    AutoMovieMotionHumanSport: {
      athletics: "athletics",
      ballSport: "ballSport",
      kickBall: "kickBall",
      racket: "racket",
    },
    AutoMovieMotionHumanStageFight: {
      slap: "slap",
      backhand: "backhand",
      poke: "poke",
      shove: "shove",
      stageSlap: "stageSlap",
      stagePalmStrike: "stagePalmStrike",
      stageHeadbutt: "stageHeadbutt",
    },
    AutoMovieMotionHumanStandingTransitions: {
      takeAKnee: "takeAKnee",
      kneelBriefly: "kneelBriefly",
      kneelSit: "kneelSit",
      squatSit: "squatSit",
      braceForImpact: "braceForImpact",
      stepOver: "stepOver",
    },
    AutoMovieMotionHumanStretching: {
      stretch: "stretch",
    },
    AutoMovieMotionHumanStrike: {
      stageBladeFootwork: "stageBladeFootwork",
      enGarde: "enGarde",
      cut: "strikeCut",
      lunge: "lunge",
      parry: "parry",
      bind: "bind",
      riposte: "riposte",
      taken: "taken",
      step: "step",
      guard: "strikeGuard",
      knee: "knee",
      punch: "punch",
      closeStrike: "closeStrike",
      footStrike: "footStrike",
      kick: "kick",
      defend: "defend",
      jab: "jab",
      cross: "cross",
      leadHook: "leadHook",
      rearHook: "rearHook",
      leadUppercut: "leadUppercut",
      rearUppercut: "rearUppercut",
      chainPunch: "chainPunch",
      rearChainPunch: "rearChainPunch",
      backfist: "backfist",
      hammerfist: "hammerfist",
      palmHeel: "palmHeel",
      horizontalElbow: "horizontalElbow",
      risingElbow: "risingElbow",
      descendingElbow: "descendingElbow",
      spinningElbow: "spinningElbow",
      spinningBackfist: "spinningBackfist",
      headbutt: "headbutt",
      sideKick: "sideKick",
      backKick: "backKick",
      hookKick: "hookKick",
      crescentKick: "crescentKick",
      meiaLuaDeFrente: "meiaLuaDeFrente",
      armada: "armada",
      axeKick: "axeKick",
      stomp: "stomp",
      legSweep: "legSweep",
      spinningHookKick: "spinningHookKick",
      jumpingSideKick: "jumpingSideKick",
      roundKick: "roundKick",
      switchKick: "switchKick",
      pushKick: "pushKick",
      teep: "teep",
      leadKnee: "leadKnee",
      rearKnee: "rearKnee",
    },
    AutoMovieMotionHumanSurfaceTasks: {
      wipe: "wipe",
    },
    AutoMovieMotionHumanSwimming: {
      immersed: "immersed",
      butterfly: "butterfly",
    },
    AutoMovieMotionHumanTasks: {
      holdInfant: "holdInfant",
      paintStroke: "paintStroke",
      hoeBed: "hoeBed",
      setBrick: "setBrick",
      carryWorkLoad: "carryWorkLoad",
      workUnderCar: "workUnderCar",
      wrapBandage: "wrapBandage",
      sewStitch: "sewStitch",
      knitStitch: "knitStitch",
      cprReach: "cprReach",
      cprChestResponse: "cprChestResponse",
    },
    AutoMovieMotionHumanTerrain: {
      mediumWalk: "mediumWalk",
      support: "support",
      scramble: "scramble",
      slideOff: "slideOff",
      traverse: "traverse",
      climbStairs: "climbStairs",
    },
    AutoMovieMotionHumanThrowing: {
      throwObject: "throwObject",
      throwBall: "throwBall",
      strideThrow: "strideThrow",
      catchObject: "catchObject",
    },
    AutoMovieMotionHumanToolUse: {
      useTool: "useTool",
    },
    AutoMovieMotionHumanTouch: {
      touch: "touch",
      kiss: "kiss",
      highFive: "highFive",
    },
    AutoMovieMotionHumanUtensilTasks: {
      snip: "snip",
      pinchChopsticks: "pinchChopsticks",
      cutWithKnifeAndFork: "cutWithKnifeAndFork",
      sweep: "sweep",
      mop: "mop",
      vacuum: "vacuum",
      openJar: "openJar",
      openBottle: "openBottle",
      wrenchTurn: "wrenchTurn",
      drill: "utensilTasksDrill",
    },
    AutoMovieMotionHumanVehicleCabin: {
      drive: "drive",
      pilot: "pilot",
    },
    AutoMovieMotionHumanVehicleRiding: {
      rollerSkate: "rollerSkate",
      unicycle: "unicycle",
      windsurf: "windsurf",
      kitesurf: "kitesurf",
      waterSki: "waterSki",
      rideElephant: "rideElephant",
      rideMechanicalBull: "rideMechanicalBull",
      rideMotorcycle: "rideMotorcycle",
      rideScooter: "rideScooter",
      rideSeated: "rideSeated",
    },
    AutoMovieMotionHumanWardrobe: {
      dressHat: "dressHat",
      dressGlasses: "dressGlasses",
      dressHelmet: "dressHelmet",
      placeOverHead: "placeOverHead",
      thread: "thread",
      dress: "dress",
      wardrobe: "wardrobe",
    },
    AutoMovieMotionHumanWorkout: {
      dance: "dance",
      mountainPose: "mountainPose",
      workout: "workout",
      floorHold: "floorHold",
      deadHang: "deadHang",
      hangRings: "hangRings",
      exercise: "exercise",
    },
  } as const satisfies {
    readonly [O in TemplateOwner]?: {
      readonly [K in TemplateMember<Exports[O]>]?: string;
    };
  };

  /** `PUBLIC_NAMES` naming every public template the package exports. */
  export type IPublicNamesComplete = {
    readonly [O in TemplateOwner]: {
      readonly [K in TemplateMember<Exports[O]>]: string;
    };
  };

  /** The inputs a template takes. */
  type TemplateParams<T> =
    T extends IAutoMovieMotionHumanTemplate<infer P> ? P : never;

  type Names = typeof PUBLIC_NAMES;

  /** The template an owner exports under a member name. */
  type Exported<O, K> = O extends keyof Exports
    ? K extends keyof Exports[O]
      ? Exports[O][K]
      : never
    : never;

  /** Each bound public template's gallery name with its inputs. */
  type PublicEntry = {
    [O in keyof Names]: {
      [K in keyof Names[O]]: {
        name: Names[O][K];
        params: TemplateParams<Exported<O, K>>;
      };
    }[keyof Names[O]];
  }[keyof Names];


  const publicActions: IBinding[] = Object.entries(PUBLIC_NAMES).flatMap(
    ([owner, members]: [string, Record<string, string>]): IBinding[] =>
      Object.entries(members).map(
        ([member, name]: [string, string]): IBinding => {
          const template: Template = (
            Motions as unknown as Record<string, Record<string, Template>>
          )[owner]![member]!;
          const family: string = owner.slice("AutoMovieMotionHuman".length);
          return action(
            family[0]!.toLowerCase() + family.slice(1),
            name,
            template,
            `${owner}.${member}`,
          );
        },
      ),
  );

  // Bound after the public templates, so an internal motion or a variant with
  // fixed parameters of the same name replaces nothing but a public binding
  // of its own template, such as `putDown` with its playing form.
  const hand = [
    action("stance", "thinking", AutoMovieMotionHumanRest.rest, "AutoMovieMotionHumanRest.rest", HUMAN_STANCE_THINKING),
    action("habit", "rubEyes", prepareRubEyes, "prepareRubEyes"),
    action("habit", "checkWatch", checkWatch, "checkWatch"),
    action("actions", "putDown", AutoMovieMotionHumanHandling.putDown, "AutoMovieMotionHumanHandling.putDown", undefined, AutoMovieMotionHumanHandling.putDownPlaying, "AutoMovieMotionHumanHandling.putDownPlaying"),
    action("actions", "swim", prepareSurfaceSwim, "prepareSurfaceSwim"),
    action("martialArt", "karatePunches", AutoMovieMotionHumanMartialArt.martialArt, "AutoMovieMotionHumanMartialArt.martialArt", { kind: "chokuZuki" }),
    action("martialArt", "frontStance", AutoMovieMotionHumanMartialArt.martialArt, "AutoMovieMotionHumanMartialArt.martialArt", { kind: "frontStance" }),
    action("upperGesture", "gestureWave", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "wave" }),
    action("upperGesture", "gestureBeckon", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "beckon" }),
    action("upperGesture", "gestureBow", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "bow" }),
    action("upperGesture", "gestureCheer", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "cheer" }),
    action("upperGesture", "gestureClap", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "clap" }),
    action("upperGesture", "gestureNod", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "nod" }),
    action("upperGesture", "gesturePalmsUp", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "palmsUp" }),
    action("upperGesture", "gestureChinLift", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "chinLift" }),
    action("upperGesture", "gestureRubHands", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "rubHands" }),
    action("upperGesture", "gestureStopPalm", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm" }),
    action("swim", "frontCrawl", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "frontCrawl" }),
    action("swim", "backstroke", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "backstroke" }),
    action("swim", "breaststroke", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "breaststroke" }),
    action("swim", "dogPaddle", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "dogPaddle" }),
    action("swim", "falter", prepareSurfaceSwim, "prepareSurfaceSwim", { kind: "falter" }),
    action("athletics", "sprintStart", AutoMovieMotionHumanSport.athletics, "AutoMovieMotionHumanSport.athletics"),
    action("sport", "throwIn", AutoMovieMotionHumanSport.ballSport, "AutoMovieMotionHumanSport.ballSport", { kind: "throwIn" }),
    action("sport", "setShot", AutoMovieMotionHumanSport.ballSport, "AutoMovieMotionHumanSport.ballSport", { kind: "setShot" }),
    action("throwing", "twoHandCatch", AutoMovieMotionHumanThrowing.catchObject, "AutoMovieMotionHumanThrowing.catchObject"),
    action("sport", "volleyDig", AutoMovieMotionHumanSport.ballSport, "AutoMovieMotionHumanSport.ballSport", { kind: "dig" }),
    action("sport", "volleySet", AutoMovieMotionHumanSport.ballSport, "AutoMovieMotionHumanSport.ballSport", { kind: "set" }),
    action("fencing", "wind", AutoMovieMotionHumanFencing.thrust, "AutoMovieMotionHumanFencing.thrust"),
    action("sport", "kickRight", AutoMovieMotionHumanSport.kickBall, "AutoMovieMotionHumanSport.kickBall", { foot: "right" }),
    action("sport", "kickLeft", AutoMovieMotionHumanSport.kickBall, "AutoMovieMotionHumanSport.kickBall", { foot: "left" }),
    action("dance", "sway", AutoMovieMotionHumanWorkout.dance, "AutoMovieMotionHumanWorkout.dance", { kind: "sway" }),
    action("emblem", "airQuotes", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_AIR_QUOTES),
    action("emblem", "comeHere", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COME_HERE),
    action("emblem", "countFive", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_FIVE),
    action("emblem", "countFour", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_FOUR),
    action("emblem", "countOne", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_ONE),
    action("emblem", "countThree", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_THREE),
    action("emblem", "countTwo", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_COUNT_TWO),
    action("emblem", "crossedFingers", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_CROSSED_FINGERS),
    action("emblem", "dontKnow", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_DONT_KNOW),
    action("emblem", "fingerSnap", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_FINGER_SNAP),
    action("emblem", "halt", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_HALT),
    action("emblem", "handsUp", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_HANDS_UP),
    action("emblem", "okSign", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_OK_SIGN),
    action("emblem", "palmsTogether", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_PALMS_TOGETHER),
    action("emblem", "shakeFist", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_SHAKE_FIST),
    action("emblem", "thumbsDown", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_THUMBS_DOWN),
    action("emblem", "thumbsUp", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_THUMBS_UP),
    action("emblem", "victorySign", AutoMovieMotionHumanEveryday.gesture, "AutoMovieMotionHumanEveryday.gesture", HUMAN_GESTURE_EMBLEM_VICTORY_SIGN),
    action("emblem", "handOnHeart", AutoMovieMotionHumanTouch.touch, "AutoMovieMotionHumanTouch.touch", HUMAN_TOUCH_EMBLEM_HAND_ON_HEART),
    action("emblem", "blownKiss", AutoMovieMotionHumanTouch.touch, "AutoMovieMotionHumanTouch.touch", HUMAN_TOUCH_EMBLEM_BLOWN_KISS),
    action("emblem", "blownKissSend", AutoMovieMotionHumanTouch.touch, "AutoMovieMotionHumanTouch.touch", HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND),
    action("social", "whisper", humanSocialWhisper, "HumanSocial.whisper"),
    action("social", "cheekKiss", humanSocialCheekKiss, "HumanSocial.cheekKiss"),
    action("social", "foreheadKiss", humanSocialForeheadKiss, "HumanSocial.foreheadKiss"),
    action("social", "shoulderPat", humanSocialShoulderPat, "HumanSocial.shoulderPat"),
    action("social", "comfort", humanSocialComfort, "HumanSocial.comfort"),
    action("social", "fistBump", humanSocialFistBump, "HumanSocial.fistBump"),
    action("social", "lowFive", humanSocialLowFive, "HumanSocial.lowFive"),
    action("social", "pinkyPromise", humanSocialPinkyPromise, "HumanSocial.pinkyPromise"),
    action("social", "firmPress", humanSocialFirmPress, "HumanSocial.firmPress"),
    action("social", "flickOff", humanSocialFlickOff, "HumanSocial.flickOff"),
    action("floor", "turnOver", turnOver, "turnOver"),
    action("floor", "logRoll", logRoll, "logRoll"),
    action("wardrobe", "tipHat", tipHat, "tipHat"),
    action("wardrobe", "slipRing", slipRing, "slipRing"),
    action("wardrobe", "presentHand", presentHand, "presentHand"),
    action("wardrobe", "dressPartner", dressPartner, "dressPartner"),
    action("wardrobe", "coatPartner", coatPartner, "coatPartner"),
    action("wardrobe", "bindPartner", bindPartner, "bindPartner"),
    action("affordance", "openDoor", humanTravelLeafOpenDoor, "HumanTravelLeaf.openDoor"),
    action("affordance", "pour", pour, "pour"),
    action<IAutoMovieMotionHumanBikeTransfer, "bikeTransfer">("ride", "bikeTransfer", (context) => prepareMobilityPlan(context, HumanBikeTransfer), "HumanBikeTransfer"),
    action("handling", "carryHang", carryHang, "carryHang"),
    action("handling", "regrasp", regrasp, "regrasp"),
    action("stageFight", "stageProp", HumanStageProp, "HumanStageProp"),
    action("support", "borne", humanCarriedBorne, "HumanCarried.borne"),
    action("support", "bearing", humanCarriedBearing, "HumanCarried.bearing"),
    action("support", "assistedTransferBody", prepareAssistedTransferRole, "HumanAssistedTransfer.plan"),
    action("support", "holdHandles", HumanHoldHandles, "HumanHoldHandles"),
  ] as const;

  /** Each internal motion's or variant's name with its inputs. */
  type HandEntry<B = (typeof hand)[number]> =
    B extends IBinding<infer N, infer V> ? { name: N; params: V } : never;

  /** Every bound name with the inputs a scene writes for it. */
  export type IActionEntry = PublicEntry | HandEntry;

  const actions: readonly IBinding[] = [...publicActions, ...hand];
  export const templates: ReadonlyMap<string, IBinding> = new Map(
    actions.map((binding): [string, IBinding] => [binding.name, binding]),
  );

  export const mutuals = {
    hug,
    shoulderClasp,
    fistBump: humanSocialBump,
    toast: humanSocialToast,
    toastOfFour: humanSocialToastOfFour,
    rockPaperScissors: humanSocialRockPaperScissors,
    armWrestle: humanSocialArmWrestle,
    thumbWrestle: humanSocialThumbWrestle,
    grappling: humanCoupledGrappling,
    carry: humanCoupledCarry,
    helpUp: humanCoupledHelpUp,
    supportWalk: humanCoupledSupportWalk,
    assistedTransfer: assistedTransferMutual,
  };

  export interface IMutualBinding {
    record: IAutoMovieMotionHumanMutual;
  }

  const joined: ReadonlyMap<string, IMutualBinding> = new Map(
    Object.entries(mutuals).map(([name, record]): [string, IMutualBinding] => [
      name,
      { record: record as IAutoMovieMotionHumanMutual },
    ]),
  );

  export function mutual(name: string): IMutualBinding | undefined {
    return joined.get(name);
  }

  export function aidTrack(
    placement: IAutoMovieMotionHumanObject.IPlacement,
    params: IAutoMovieMotionHumanAidWalk,
  ): (t: number) => IAutoMovieRigidTransform {
    return HumanAidWalk.track(AutoMovieMotionHumanObject.prepareFrame()(placement), params);
  }

  /**
   * What a command without a bound template needs, naming the issue that files
   * it when `MISSING_COMMANDS` lists one.
   *
   * @param name The command's gallery name.
   * @returns The need, as a refusal states it.
   */
  export function missingAction(name: string): string {
    const issue: number | undefined = (
      MISSING_COMMANDS as Readonly<Record<string, number>>
    )[name];
    return issue === undefined
      ? `a prepared template for "${name}" in @automovie/motions`
      : `a prepared template for "${name}" in @automovie/motions, filed as #${issue}`;
  }
}
