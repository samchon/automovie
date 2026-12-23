import type {
  AutoMovieHumanSide,
  IAutoMovieError,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSocial,
  IAutoMovieMotionHumanStageProp,
} from "@automovie/interface";
import * as Motions from "@automovie/motions";
import {
  AutoMovieMotionHumanAerial,
  AutoMovieMotionHumanAquatic,
  AutoMovieMotionHumanGroup,
  AutoMovieMotionHumanMartialArt,
  AutoMovieMotionHumanRest,
  AutoMovieMotionHumanSocial,
  AutoMovieMotionHumanSport,
  AutoMovieMotionHumanWorkout,
} from "@automovie/motions";

import { bindMotionTemplate } from "./bindMotionTemplate";
import { galleryGesturePreset } from "./galleryGestureStroke";
import { MISSING_COMMANDS } from "./MISSING_COMMANDS";
import { buildingTopicInventory } from "./topics/buildingTopicInventory";
import { devicesTopicInventory } from "./topics/devicesTopicInventory";
import { faceTopicInventory } from "./topics/faceTopicInventory";
import { gestureTopicInventory } from "./topics/gestureTopicInventory";
import { householdTopicInventory } from "./topics/householdTopicInventory";
import { socialTopicInventory } from "./topics/socialTopicInventory";
import { workTopicInventory } from "./topics/workTopicInventory";
import { wornTopicInventory } from "./topics/wornTopicInventory";

/** Package-defined templates available to the website's serialized action IDs. */
export namespace MotionInventory {
  /** A public template, or a wrapper that states one of its parameters apart. */
  export type Builder<P> = (
    params: P,
  ) => IAutoMovieMotionHumanPlay | IAutoMovieResult.IFailure<null, IAutoMovieMotionError>;

  export interface ISource {
    expression: string;
    public: boolean;
    fixed?: object;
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
    bind(params: V): IAutoMovieResult<IAutoMovieMotionHumanPlay, IAutoMovieError, null>;
  }

  /** An input a serialized caller must have written, and when it is owed. */
  export interface IRequiredParameter {
    field: string;
    accepts: (value: unknown) => boolean;
    when?: (input: Readonly<Record<string, unknown>>) => boolean;
  }

  /** A gallery name with a presentation family or owed inputs of its own. */
  export interface IRegistration {
    readonly name: string;
    readonly family?: string;
    readonly required?: readonly IRequiredParameter[];
  }

  type Registration = string | IRegistration;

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

  /** Current frame inputs coexist with earlier saved contact records. */
  function frameTarget(value: unknown): boolean {
    return record(value) && isString(value.type) &&
      (value.type !== "site" || isString(value.site)) &&
      (value.type !== "world" || (record(value.transform) &&
        vector(value.transform.position) && record(value.transform.rotation)));
  }

  const declaredTarget: IRequiredParameter = {
    field: "target", accepts: frameTarget, when: (input) => "target" in input,
  };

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
  type Template = Builder<never>;

  /** The members of a public owner that are action templates. */
  type TemplateMember<O> = {
    [K in keyof O]: O[K] extends Template ? K : never;
  }[keyof O] &
    string;

  type Exports = typeof Motions;

  /** The public owners that declare at least one action template. */
  export type TemplateOwner = {
    [K in keyof Exports]: K extends `AutoMovieMotionHuman${string}`
      ? ITypeSlot<TemplateMember<Exports[K]>> extends ITypeSlot<never>
        ? never
        : K
      : never;
  }[keyof Exports];

  /** Gallery names of public templates, by owner and member. */
  export type Registry = {
    readonly [O in TemplateOwner]?: {
      readonly [K in TemplateMember<Exports[O]>]?: Registration;
    };
  };

  /** What the file of one subject in `topics` adds to the inventory. */
  export interface ITopic {
    /** The gallery name of each template of the subject. */
    readonly names: Registry;

    /** Further names, each fixing distinct inputs of a public template. */
    readonly presets: readonly IBinding[];
  }

  /**
   * The gallery name of every public action template, by owner and member. The
   * files of `topics` add the names of their subjects.
   *
   * It satisfies a shape derived from the package's exports, so a name for a
   * template the package no longer exports fails the type check. A public
   * template it does not name yet fails `MotionInventory.test.ts` against
   * `IPublicNamesComplete`, in CI's test build, so a template exported but
   * not yet committed in a shared checkout breaks no other package's build. A
   * member name is the gallery name, except where several public owners
   * declare it; there each owner prefixes it.
   */
  const registrations = {
    AutoMovieMotionHumanAerial: {
      canopyDescent: "canopyDescent",
      jump: "aerialJump",
      salto: "salto",
      land: "land",
      dive: "dive",
    },
    AutoMovieMotionHumanAffordance: {
      operate: "operate",
      openDoor: "openDoor",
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
      swim: "swim",
      treadWater: "treadWater",
      floating: "floating",
    },
    AutoMovieMotionHumanArchery: {
      quiverDraw: "quiverDraw",
      nock: "nock",
      drawBow: "drawBow",
      loose: "loose",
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
    AutoMovieMotionHumanCannon: {
      sponge: "sponge",
      load: "load",
      ram: "ram",
      prime: "prime",
      point: "point",
      pullLanyard: "pullLanyard",
    },
    AutoMovieMotionHumanCar: {
      getIn: "getIn",
    },
    AutoMovieMotionHumanCarrier: {
      approachCart: "approachCart",
      pushCart: "pushCart",
      push: "push",
      holdHandles: "holdHandles",
    },
    AutoMovieMotionHumanCarrying: {
      slideOnSurface: "slideOnSurface",
      liftTwoHand: "liftTwoHand",
      setDownTwoHand: "setDownTwoHand",
      turn: "turn",
      carryBox: "carryBox",
      carryTray: "carryTray",
      carry: "carry",
      carryHang: "carryHang",
      walkWithLoad: "walkWithLoad",
    },
    AutoMovieMotionHumanCourt: {
      chestPass: "chestPass",
      dribble: "dribble",
      guard: "courtGuard",
      stageCatch: "stageCatch",
      highHandContest: "highHandContest",
      jumpShot: "jumpShot",
      layup: "layup",
      rebound: "rebound",
      boxOut: "boxOut",
      ready: "ready",
    },
    AutoMovieMotionHumanCrossbow: {
      spanStirrup: "spanStirrup",
      spanCranequin: "spanCranequin",
      loadBolt: "loadBolt",
      aim: "aim",
      shoot: "shoot",
    },
    AutoMovieMotionHumanDarts: {
      throwDart: "throwDart",
    },
    AutoMovieMotionHumanDressing: {
      fasten: "fasten",
      separatingZip: "separatingZip",
    },
    AutoMovieMotionHumanDrill: {
      drill: "drillDrill",
    },
    AutoMovieMotionHumanEveryday: {
      seatedHold: "seatedHold",
      patSurface: "patSurface",
      overShoulderGlance: "overShoulderGlance",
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
      rubEyes: "rubEyes",
      checkWatch: "checkWatch",
      checkPhone: "checkPhone",
      photograph: {
        name: "photograph",
        required: [
          { field: "prop", accepts: isString },
          { field: "target", accepts: (value): boolean => record(value) && isString(value.type) },
        ],
      },
      photographPlaying: "photographPlaying",
      selfie: "selfie",
      smoke: "smoke",
      lightCigarette: "lightCigarette",
      recordSmartphoneVideo: "recordSmartphoneVideo",
      strikeMatchAndSmokeCycle: "strikeMatchAndSmokeCycle",
      applyLipstick: "applyLipstick",
      applyCream: "applyCream",
      blowNose: {
        name: "blowNose",
        required: [
          { field: "head", accepts: (value): boolean => typeof value === "number" },
        ],
      },
      fanSelf: "fanSelf",
    },
    AutoMovieMotionHumanFingerActs: {
      text: "text",
      turnPage: "turnPage",
      dealCard: "dealCard",
      countMoney: "countMoney",
      regrasp: "regrasp",
    },
    AutoMovieMotionHumanFencing: {
      armedTravel: "armedTravel",
      dropWeapon: "dropWeapon",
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
    AutoMovieMotionHumanRifle: {
      makeReady: "makeReady",
      presentRifle: "presentRifle",
      fireRifle: "fireRifle",
      misfireRifle: "misfireRifle",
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
      crabWalk: {
        name: "crabWalk",
        required: [{ field: "to", accepts: vector }],
      },
      lieOnSurface: "lieOnSurface",
      turnOver: "turnOver",
      logRoll: "logRoll",
    },
    AutoMovieMotionHumanGait: {
      tiptoe: "tiptoe",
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
      timidWalk: "timidWalk",
      sneak: "sneak",
      powerWalk: "powerWalk",
      panickedRun: "panickedRun",
      angryMarch: "angryMarch",
      formalParadeMarch: "formalParadeMarch",
      exhaustedStumble: "exhaustedStumble",
      intoxicatedStagger: "intoxicatedStagger",
      limp: "limp",
      lumbarSupportWalk: "lumbarSupportWalk",
      elderlyWalk: "elderlyWalk",
      joyfulSkip: "joyfulSkip",
      runwayStrut: "runwayStrut",
      cautiousRetreatWalk: "cautiousRetreatWalk",
    },
    AutoMovieMotionHumanGrappling: {
      grapple: "grapple",
      clinch: "clinch",
      headlock: "headlock",
      restrain: "restrain",
      grab: "grab",
      hairPull: "hairPull",
    },
    AutoMovieMotionHumanGroup: {
      reactToCue: "reactToCue",
      borne: "borne",
    },
    AutoMovieMotionHumanGymnastics: {
      handstand: "handstand",
      tumble: "tumble",
      barSwing: "barSwing",
    },
    AutoMovieMotionHumanHandling: {
      pickUp: "pickUp",
      takeFromCarrier: "takeFromCarrier",
      putDown: "putDown",
      putDownPlaying: "putDownPlaying",
      play: "play",
      harp: "harp",
      bring: "bring",
      putDownAperture: "putDownAperture",
      drawFromCarrier: "drawFromCarrier",
      pour: {
        name: "pour",
        required: [{ field: "timing", accepts: pourTiming }],
      },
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
      washAndDryDishes: "washAndDryDishes",
      makeBed: "makeBed",
      hangAndIronLaundry: "hangAndIronLaundry",
      waterPlant: "waterPlant",
      operateCurtainsAndWindow: "operateCurtainsAndWindow",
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
      aidWalk: "aidWalk",
      turnInPlace: "turnInPlace",
      sideShuffle: "sideShuffle",
      crouchWalk: "crouchWalk",
      routeWithStop: "routeWithStop",
    },
    AutoMovieMotionHumanMartialArt: {
      martialArt: "martialArt",
    },
    AutoMovieMotionHumanMat: {
      burpee: "burpee",
      benchPress: "benchPress",
      pushUp: "pushUp",
      sidePlank: "sidePlank",
      plank: "plank",
      mountainClimber: "mountainClimber",
      crunch: "crunch",
      sitUp: "sitUp",
      bicycleCrunch: "bicycleCrunch",
      lyingLegRaise: "lyingLegRaise",
      gluteBridge: "gluteBridge",
      hipThrust: "hipThrust",
      russianTwist: "russianTwist",
      birdDog: "birdDog",
      sunSalutation: "sunSalutation",
    },
    AutoMovieMotionHumanMelee: {
      clubSwing: "clubSwing",
      clubStrike: "clubStrike",
      knifeSlash: "knifeSlash",
      knifeBackslash: "knifeBackslash",
      knifeStab: "knifeStab",
      stabOverhand: "stabOverhand",
    },
    AutoMovieMotionHumanMovingSupport: {
      supportTransfer: "movingSupportSupportTransfer",
      ride: "ride",
    },
    AutoMovieMotionHumanMusic: {
      conduct: "conduct",
      bowViolin: "bowViolin",
      playGuitar: "playGuitar",
      playDrumKit: "playDrumKit",
      playWindInstrument: "playWindInstrument",
      playCello: "playCello",
      singWithMicrophone: "singWithMicrophone",
      djTurntableMix: "djTurntableMix",
    },
    AutoMovieMotionHumanPercussion: {
      cymbalStrike: "cymbalStrike",
      sideDrumStrike: "sideDrumStrike",
    },
    AutoMovieMotionHumanDance: {
      partyGroove: "partyGroove",
      musicHeadBob: "musicHeadBob",
      clubGroove: "clubGroove",
      hipHopGroove: "hipHopGroove",
      popChoreo: "popChoreo",
      celebratoryDance: "celebratoryDance",
      jazzCharleston: "jazzCharleston",
      balletFundamentals: "balletFundamentals",
    },
    AutoMovieMotionHumanPlay: {
      rockPaperScissors: "rockPaperScissors",
      boardGameMove: "boardGameMove",
      shuffleAndFanCards: "shuffleAndFanCards",
    },
    AutoMovieMotionHumanProduction: { operateFilmGear: "operateFilmGear" },
    AutoMovieMotionHumanShowcase: {
      modelShowcasePose: "modelShowcasePose",
      turnaroundShowcase: "turnaroundShowcase",
      portraitSelfiePose: "portraitSelfiePose",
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
      slipOnIce: "slipOnIce",
      give: "give",
      slapped: "slapped",
      grabbed: "grabbed",
      leanBack: "leanBack",
      startle: "startle",
      wetFloorSlipAndRecover: "wetFloorSlipAndRecover",
      startledJumpBack: "startledJumpBack",
      confusedLookAround: "confusedLookAround",
      duck: "duck",
      diveForCover: "diveForCover",
      dodge: "dodge",
      stagger: "stagger",
      shoved: "shoved",
    },
    AutoMovieMotionHumanRest: {
      rest: "rest",
      crossedArms: "crossedArms",
      handsOnHips: "handsOnHips",
      boastAkimbo: "boastAkimbo",
      handsBehindBack: "handsBehindBack",
      claspedHandsFront: "claspedHandsFront",
    },
    AutoMovieMotionHumanRitual: {
      signOfCross: "signOfCross",
      genuflect: "genuflect",
      meditateAndYogaPoses: "meditateAndYogaPoses",
      formalBowAndPrayer: "formalBowAndPrayer",
    },
    AutoMovieMotionHumanSeatedTransitions: {
      sit: "seatedTransitionsSit",
      sitCarried: "sitCarried",
      rise: "rise",
      shift: "shift",
      crossAnkleOverKnee: "crossAnkleOverKnee",
      seatedHeelBounce: "seatedHeelBounce",
    },
    AutoMovieMotionHumanSocial: {
      whisper: "whisper",
      cheekKiss: "cheekKiss",
      foreheadKiss: "foreheadKiss",
      shoulderPat: "shoulderPat",
      comfort: "comfort",
      fistBump: "fistBump",
      lowFive: "lowFive",
      pinkyPromise: "pinkyPromise",
      firmPress: "firmPress",
      flickOff: "flickOff",
      supportedWalk: "supportedWalk",
    },
    AutoMovieMotionHumanSport: {
      athletics: "athletics",
      ballSport: "ballSport",
      kickBall: "kickBall",
      forehand: "forehand",
      racket: "racket",
      relayPass: "relayPass",
      baseball: "baseball",
      header: "header",
      parkourVault: "parkourVault",
      chestTrap: "chestTrap",
      thighTrap: "thighTrap",
      goalkeeperDive: "goalkeeperDive",
      slidingTackle: "slidingTackle",
      fosburyFlop: "fosburyFlop",
      hammerTurn: "hammerTurn",
      implementHit: "implementHit",
    },
    AutoMovieMotionHumanStageFight: {
      slap: "slap",
      backhand: "backhand",
      poke: "poke",
      shove: "shove",
      stageSlap: "stageSlap",
      stagePalmStrike: "stagePalmStrike",
      stageHeadbutt: "stageHeadbutt",
      stageProp: {
        name: "stageProp",
        required: [
          { field: "frame", accepts: frameTarget, when: (input) => "path" in input || "frame" in input },
          { field: "path", accepts: Array.isArray, when: (input) => "path" in input || "frame" in input },
          { field: "beat", when: (input) => !("frame" in input) || "beat" in input,
            accepts: oneOf<IAutoMovieMotionHumanStageProp["beat"]>(
              "figureEight",
              "overheadCircle",
              "block",
              "yield",
              "boss",
              "rim",
              "offset",
              "linked",
            ) },
          { field: "prop", accepts: isString },
        ],
      },
      propCue: "propCue",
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
      seatedFold: "seatedFold",
      hurdlerStretch: "hurdlerStretch",
      pnfHamstring: "pnfHamstring",
    },
    AutoMovieMotionHumanTextile: {
      foldTowel: "foldTowel",
      waveFlag: "waveFlag",
      shakeSheet: "shakeSheet",
      pullRope: "pullRope",
      tieShoelace: "tieShoelace",
    },
    AutoMovieMotionHumanWeather: {
      umbrellaCycle: "umbrellaCycle",
      coldShiverAndWarm: "coldShiverAndWarm",
      braceAgainstWind: "braceAgainstWind",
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
      closeStrike: {
        name: "closeStrike",
        required: [
          declaredTarget,
          { field: "at", accepts: target, when: (input) => !("target" in input) || "at" in input },
          { field: "technique", accepts: oneOf<IAutoMovieMotionHumanCloseStrike.Technique>(
              "horizontalElbow",
              "risingElbow",
              "descendingElbow",
              "spinningElbow",
              "spinningBackfist",
              "headbutt",
            ) },
        ],
      },
      footStrike: {
        name: "footStrike",
        required: [
          declaredTarget,
          { field: "at", accepts: target, when: (input) => !("target" in input) || "at" in input },
          { field: "technique", accepts: oneOf<IAutoMovieMotionHumanFootStrike.Technique>(
              "side",
              "back",
              "hook",
              "crescent",
              "axe",
              "stomp",
              "sweep",
            ) },
        ],
      },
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
      wipeVerticalAndGlass: "wipeVerticalAndGlass",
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
      stairsWithHandrailOrLoad: "stairsWithHandrailOrLoad",
      avoidPuddleOrDebris: "avoidPuddleOrDebris",
    },
    AutoMovieMotionHumanThrowing: {
      pass: "pass",
      throwObject: "throwObject",
      throwBall: "throwBall",
      strideThrow: "strideThrow",
      catchObject: "catchObject",
      fieldGrounder: "fieldGrounder",
    },
    AutoMovieMotionHumanToolUse: {
      useTool: "useTool",
      useToolPlaying: "useToolPlaying",
    },
    AutoMovieMotionHumanTouch: {
      touch: "touch",
      kiss: {
        name: "kiss",
        required: [
          declaredTarget,
          { field: "region", accepts: isString, when: (input) => !("target" in input) || "partner" in input },
          { field: "partner", accepts: isString, when: (input) => !("target" in input) || "region" in input },
        ],
      },
      highFive: "highFive",
      handOnHeart: { name: "handOnHeart", family: "emblem" },
      blownKiss: { name: "blownKiss", family: "emblem" },
      blownKissSend: { name: "blownKissSend", family: "emblem" },
    },
    AutoMovieMotionHumanUtensilTasks: {
      snip: "snip",
      pinchChopsticks: "pinchChopsticks",
      scoop: "scoop",
      cutWithKnifeAndFork: "cutWithKnifeAndFork",
      sweep: "sweep",
      mop: "mop",
      vacuum: "vacuum",
      cleanFloorAlongPath: "cleanFloorAlongPath",
      openJar: "openJar",
      openBottle: "openBottle",
      wrenchTurn: "wrenchTurn",
      drill: "utensilTasksDrill",
      turnFastener: "turnFastener",
      crankJack: "crankJack",
      reseatWheel: "reseatWheel",
    },
    AutoMovieMotionHumanAnimalLeading: {
      leadAnimal: "leadAnimal",
    },
    AutoMovieMotionHumanAssistive: {
      wheelchairSelfPropel: "wheelchairSelfPropel",
      wheelchairIndependentTransfer: "wheelchairIndependentTransfer",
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
      mountSeated: "mountSeated",
      bikeTransfer: "bikeTransfer",
    },
    AutoMovieMotionHumanWardrobe: {
      dressHat: "dressHat",
      dressGlasses: "dressGlasses",
      dressHelmet: "dressHelmet",
      placeOverHead: "placeOverHead",
      thread: "thread",
      jacketOn: "jacketOn",
      dress: "dress",
      wardrobe: "wardrobe",
      tipHat: "tipHat",
      slipRing: "slipRing",
      presentHand: "presentHand",
      dressPartner: "dressPartner",
      coatPartner: "coatPartner",
      bindPartner: "bindPartner",
      drapeCoatPartner: "drapeCoatPartner",
      donSocksGlovesBelt: "donSocksGlovesBelt",
      donBackpackOrBag: "donBackpackOrBag",
    },
    AutoMovieMotionHumanWorkout: {
      dance: "dance",
      aSkip: "aSkip",
      jumpRope: "jumpRope",
      cycling: "cycling",
      rowing: "rowing",
      mountainPose: "mountainPose",
      workout: "workout",
      floorHold: "floorHold",
      deadHang: "deadHang",
      hangRings: "hangRings",
      exercise: "exercise",
    },
  } as const satisfies Registry;

  /** `PUBLIC_NAMES` naming every public template the package exports. */
  export type IPublicNamesComplete = {
    readonly [O in TemplateOwner]: {
      readonly [K in TemplateMember<Exports[O]>]: string;
    };
  };

  /** The inputs a template takes, preserving both playable and refusal overloads. */
  type TemplateParams<T> =
    T extends {
      (params: infer P1): IAutoMovieMotionHumanPlay | IAutoMovieResult.IFailure<null, IAutoMovieMotionError>;
      (params: infer P2): IAutoMovieMotionHumanPlay | IAutoMovieResult.IFailure<null, IAutoMovieMotionError>;
    }
      ? P1 | P2
      : T extends Builder<infer P>
        ? P
        : never;

  type Registrations = typeof registrations &
    typeof buildingTopicInventory.names &
    typeof devicesTopicInventory.names &
    typeof faceTopicInventory.names &
    typeof gestureTopicInventory.names &
    typeof householdTopicInventory.names &
    typeof socialTopicInventory.names &
    typeof workTopicInventory.names &
    typeof wornTopicInventory.names;
  type Names = {
    [O in keyof Registrations]: {
      [K in keyof Registrations[O]]: Registrations[O][K] extends { name: infer N }
        ? N
        : Registrations[O][K];
    };
  };

  /** The template an owner exports under a member name. */
  type Exported<O, K> = O extends keyof Exports
    ? K extends keyof Exports[O]
      ? Exports[O][K]
      : never
    : never;

  interface ITypeSlot<Value> {
    value: Value;
  }

  interface IActionInputs<Name, Params> {
    name: Name;
    params: Params;
  }

  /** Each bound public template's gallery name with its inputs. */
  type PublicEntry = {
    [O in keyof Names]: {
      [K in keyof Names[O]]: IActionInputs<Names[O][K], TemplateParams<Exported<O, K>>>;
    }[keyof Names[O]];
  }[keyof Names];

  const publicActions: IBinding[] = [];
  const publicNames: Record<string, Record<string, string>> = {};
  // Two subjects may name templates of one owner.
  const named: readonly Readonly<Record<string, Readonly<Record<string, Registration>>>>[] = [
    registrations,
    buildingTopicInventory.names,
    devicesTopicInventory.names,
    faceTopicInventory.names,
    gestureTopicInventory.names,
    householdTopicInventory.names,
    socialTopicInventory.names,
    workTopicInventory.names,
    wornTopicInventory.names,
  ];
  for (const registry of named)
    for (const [owner, members] of Object.entries(registry)) {
      const names = (publicNames[owner] ??= {});
      for (const [member, registration] of Object.entries(members)) {
        const { name, family = owner.slice("AutoMovieMotionHuman".length), required }: IRegistration =
          typeof registration === "string" ? { name: registration } : registration;
        names[member] = name;
        const template = (Motions as unknown as Record<string, Record<string, Builder<object>>>)
          [owner]?.[member];
        publicActions.push(bindMotionTemplate(
          family[0]!.toLowerCase() + family.slice(1),
          name,
          template,
          `${owner}.${member}`,
          undefined,
          required,
        ));
      }
    }

  /** Project the serialized names from the same declarations that bind their inputs. */
  export const PUBLIC_NAMES = publicNames as Names;

  // Each additional name fixes distinct inputs on a public template.
  const presets = [
    ...buildingTopicInventory.presets,
    ...devicesTopicInventory.presets,
    ...faceTopicInventory.presets,
    ...gestureTopicInventory.presets,
    ...householdTopicInventory.presets,
    ...socialTopicInventory.presets,
    ...workTopicInventory.presets,
    ...wornTopicInventory.presets,
    bindMotionTemplate(
      "group",
      "bearing",
      (p: AutoMovieMotionHumanGroup.ICarry & { role?: "bearer" | "second" }): IAutoMovieMotionHumanPlay =>
        AutoMovieMotionHumanGroup.bearing(p, p.role ?? "bearer"),
      "AutoMovieMotionHumanGroup.bearing",
    ),
    bindMotionTemplate(
      "group",
      "assistedTransferBody",
      (
        p: AutoMovieMotionHumanGroup.ITransfer & {
          role: "helper" | "helped";
          partner: string;
        },
      ): IAutoMovieMotionHumanPlay => AutoMovieMotionHumanGroup.assistedTransferBody(p, p.role, p.partner),
      "AutoMovieMotionHumanGroup.assistedTransferBody",
      undefined,
      [
        { field: "from", accepts: seat },
        { field: "to", accepts: seat },
        { field: "clasp", accepts: vector },
        { field: "role", accepts: oneOf("helper", "helped") },
        { field: "partner", accepts: isString },
      ],
    ),
    bindMotionTemplate(
      "social",
      "armWrestleRole",
      (p: AutoMovieMotionHumanSocial.IBout & { role: "first" | "second" }): IAutoMovieMotionHumanPlay =>
        AutoMovieMotionHumanSocial.armWrestleRole(p, p.role),
      "AutoMovieMotionHumanSocial.armWrestleRole",
    ),
    bindMotionTemplate(
      "social",
      "supportingWalk",
      (p: AutoMovieMotionHumanSocial.IWalk & { role: "helper" | "second" }): IAutoMovieMotionHumanPlay =>
        AutoMovieMotionHumanSocial.supportingWalk(p, p.role),
      "AutoMovieMotionHumanSocial.supportingWalk",
    ),
    bindMotionTemplate("stance", "thinking", AutoMovieMotionHumanRest.rest, "AutoMovieMotionHumanRest.rest", { left: "elbowSupport", right: "chinRest" }),
    bindMotionTemplate("martialArt", "karatePunches", AutoMovieMotionHumanMartialArt.martialArt, "AutoMovieMotionHumanMartialArt.martialArt", { kind: "chokuZuki" }),
    bindMotionTemplate("martialArt", "frontStance", AutoMovieMotionHumanMartialArt.martialArt, "AutoMovieMotionHumanMartialArt.martialArt", { kind: "frontStance" }),
    bindMotionTemplate("upperGesture", "gestureWave", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "wave" }),
    bindMotionTemplate("upperGesture", "gestureBeckon", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "beckon" }),
    bindMotionTemplate("upperGesture", "gestureBow", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "bow" }),
    bindMotionTemplate("upperGesture", "gestureCheer", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "cheer" }),
    bindMotionTemplate("upperGesture", "gestureClap", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "clap" }),
    bindMotionTemplate("upperGesture", "gestureNod", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "nod" }),
    bindMotionTemplate("upperGesture", "gesturePalmsUp", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "palmsUp" }),
    bindMotionTemplate("upperGesture", "gestureChinLift", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "chinLift" }),
    bindMotionTemplate("upperGesture", "gestureRubHands", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "rubHands" }),
    bindMotionTemplate("upperGesture", "gestureStopPalm", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm" }),
    bindMotionTemplate("swim", "frontCrawl", AutoMovieMotionHumanAquatic.swim, "AutoMovieMotionHumanAquatic.swim", { kind: "frontCrawl" }),
    bindMotionTemplate("swim", "backstroke", AutoMovieMotionHumanAquatic.swim, "AutoMovieMotionHumanAquatic.swim", { kind: "backstroke" }),
    bindMotionTemplate("swim", "breaststroke", AutoMovieMotionHumanAquatic.swim, "AutoMovieMotionHumanAquatic.swim", { kind: "breaststroke" }),
    bindMotionTemplate("swim", "dogPaddle", AutoMovieMotionHumanAquatic.swim, "AutoMovieMotionHumanAquatic.swim", { kind: "dogPaddle" }),
    bindMotionTemplate("swim", "falter", AutoMovieMotionHumanAquatic.swim, "AutoMovieMotionHumanAquatic.swim", { kind: "falter" }),
    bindMotionTemplate("sport", "throwIn", AutoMovieMotionHumanSport.ballSport, "AutoMovieMotionHumanSport.ballSport", { kind: "throwIn" }),
    bindMotionTemplate("sport", "setShot", AutoMovieMotionHumanSport.ballSport, "AutoMovieMotionHumanSport.ballSport", { kind: "setShot" }),
    bindMotionTemplate("sport", "splitStep", AutoMovieMotionHumanSport.racket, "AutoMovieMotionHumanSport.racket", { kind: "splitStep" }),
    bindMotionTemplate("sport", "golfDrive", AutoMovieMotionHumanSport.implementHit, "AutoMovieMotionHumanSport.implementHit", { kind: "golfDrive" }),
    bindMotionTemplate("sport", "golfPutt", AutoMovieMotionHumanSport.implementHit, "AutoMovieMotionHumanSport.implementHit", { kind: "golfPutt" }),
    bindMotionTemplate("sport", "baseballHit", AutoMovieMotionHumanSport.implementHit, "AutoMovieMotionHumanSport.implementHit", { kind: "baseballHit" }),
    bindMotionTemplate("sport", "goalkeeperDiveLeft", AutoMovieMotionHumanSport.goalkeeperDive, "AutoMovieMotionHumanSport.goalkeeperDive", { side: "left" }),
    bindMotionTemplate("sport", "goalkeeperDiveRight", AutoMovieMotionHumanSport.goalkeeperDive, "AutoMovieMotionHumanSport.goalkeeperDive", { side: "right" }),
    bindMotionTemplate("sport", "volleyDig", AutoMovieMotionHumanSport.ballSport, "AutoMovieMotionHumanSport.ballSport", { kind: "dig" }),
    bindMotionTemplate("sport", "volleySet", AutoMovieMotionHumanSport.ballSport, "AutoMovieMotionHumanSport.ballSport", { kind: "set" }),
    bindMotionTemplate("sport", "relayIncoming", AutoMovieMotionHumanSport.relayPass, "AutoMovieMotionHumanSport.relayPass", { role: "incoming" }),
    bindMotionTemplate("sport", "relayOutgoing", AutoMovieMotionHumanSport.relayPass, "AutoMovieMotionHumanSport.relayPass", { role: "outgoing" }),
    bindMotionTemplate("sport", "catcherCrouch", AutoMovieMotionHumanSport.baseball, "AutoMovieMotionHumanSport.baseball", { kind: "catcherCrouch" }),
    bindMotionTemplate("aerial", "frontSalto", AutoMovieMotionHumanAerial.salto, "AutoMovieMotionHumanAerial.salto", { somersaults: 1 }),
    bindMotionTemplate("aerial", "backSalto", AutoMovieMotionHumanAerial.salto, "AutoMovieMotionHumanAerial.salto", { somersaults: -1 }),
    bindMotionTemplate("sport", "kickRight", AutoMovieMotionHumanSport.kickBall, "AutoMovieMotionHumanSport.kickBall", { foot: "right" }),
    bindMotionTemplate("sport", "kickLeft", AutoMovieMotionHumanSport.kickBall, "AutoMovieMotionHumanSport.kickBall", { foot: "left" }),
    bindMotionTemplate("dance", "sway", AutoMovieMotionHumanWorkout.dance, "AutoMovieMotionHumanWorkout.dance", { kind: "sway" }),
    bindMotionTemplate("emblem", "airQuotes", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "cheer", shape: "quotes" }),
    bindMotionTemplate("emblem", "countFive", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "count5" }),
    bindMotionTemplate("emblem", "countFour", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "count4" }),
    bindMotionTemplate("emblem", "countOne", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "count1" }),
    bindMotionTemplate("emblem", "countThree", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "count3" }),
    bindMotionTemplate("emblem", "countTwo", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "count2" }),
    bindMotionTemplate("emblem", "crossedFingers", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "crossed" }),
    bindMotionTemplate("emblem", "dontKnow", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "shrug" }),
    bindMotionTemplate("emblem", "fingerSnap", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "snap" }),
    bindMotionTemplate("emblem", "okSign", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "ok" }),
    bindMotionTemplate("emblem", "palmsTogether", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "palmsTogether" }),
    bindMotionTemplate("emblem", "shakeFist", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "wave", shape: "thumbUp" }),
    // A wrist turn alone leaves the thumb oblique.
    bindMotionTemplate("emblem", "thumbsDown", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "thumbsDown", shape: "thumbUp" }),
    bindMotionTemplate("emblem", "thumbsUp", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "thumbUp", turn: 90 }),
    bindMotionTemplate("emblem", "victorySign", galleryGesturePreset, "AutoMovieMotionHumanEveryday.gesture", { kind: "stopPalm", shape: "victory" }),
  ] as const;

  /** Each authored variant's name with its inputs. */
  type PresetEntry<B = (typeof presets)[number]> =
    B extends IBinding<infer N, infer V> ? IActionInputs<N, V> : never;

  /** Every bound name with the inputs a scene writes for it. */
  export type IActionEntry = PublicEntry | PresetEntry;

  /** Every binding in the order it is declared, each under a name of its own. */
  export const actions: readonly IBinding[] = [...publicActions, ...presets];
  export const templates: ReadonlyMap<string, IBinding> = new Map(
    actions.map((binding) => [binding.name, binding]),
  );

  export interface IMutualRolePlay {
    readonly role: string;
    readonly subject: string;
    readonly play: IAutoMovieMotionHumanPlay;
  }

  export interface IMutualBinding<
    Role extends string = string,
    Params extends object = object,
  > {
    readonly roles: readonly Role[];
    readonly laws: readonly string[];
    play(
      params: Params,
      cast: Readonly<Record<Role, string>>,
      actionIds: Readonly<Record<Role, string>>,
    ): readonly IMutualRolePlay[];
  }

  type BumpParams = Omit<Parameters<typeof AutoMovieMotionHumanSocial.bump>[0], "participants"> & {
    sides: Readonly<Record<"initiator" | "responder", AutoMovieHumanSide>>;
  };
  type ToastGlass = { prop: string; rim: string };
  type ToastParams = Omit<Parameters<typeof AutoMovieMotionHumanSocial.toast>[0], "participants"> & {
    sides: Readonly<Record<"host" | "guest", AutoMovieHumanSide>>;
    glasses?: Readonly<Partial<Record<"host" | "guest", ToastGlass>>>;
  };
  type ToastOfFourInput = Parameters<typeof AutoMovieMotionHumanSocial.toastOfFour>[0];
  type ToastOfFourParams = Omit<ToastOfFourInput, "first" | "second"> & {
    first: Omit<ToastOfFourInput["first"], "participants">;
    second: Omit<ToastOfFourInput["second"], "participants">;
    sides: Readonly<Record<"host" | "guest" | "third" | "fourth", AutoMovieHumanSide>>;
    glasses?: Readonly<Partial<Record<"host" | "guest" | "third" | "fourth", ToastGlass>>>;
  };
  type DuetParams = Omit<AutoMovieMotionHumanSocial.IDuet, "first" | "second">;
  type RpsParams = Omit<AutoMovieMotionHumanSocial.IRound, "first" | "second"> & {
    players: Readonly<Record<"one" | "other", Pick<AutoMovieMotionHumanSocial.IPlayer, "side" | "sign">>>;
  };
  type ArmWrestleParams = IAutoMovieMotionHumanSocial.IArmWrestle & (
    | { sway: 0; reversals: readonly [] }
    | { reversals: readonly [AutoMovieMotionHumanSocial.IReversal, ...AutoMovieMotionHumanSocial.IReversal[]] }
  );
  type ThumbWrestleParams = Omit<Parameters<typeof AutoMovieMotionHumanSocial.thumbWrestle>[0], "first" | "second">;
  type GrapplingParams = Omit<Parameters<typeof AutoMovieMotionHumanSocial.grappling>[0], "first" | "second">;
  type CarryParams = Omit<AutoMovieMotionHumanGroup.ICarry, "partners">;
  type HelpUpParams = Omit<AutoMovieMotionHumanSocial.IHelp, "helper" | "helped">;
  type SupportWalkParams = Omit<AutoMovieMotionHumanSocial.IWalk, "helper" | "second" | "helped">;

  function pair<Role extends string, Params extends object>(
    roles: readonly [Role, Role],
    laws: readonly string[],
    build: (
      params: Params,
      cast: Readonly<Record<Role, string>>,
      actionIds: Readonly<Record<Role, string>>,
    ) => readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay],
  ): IMutualBinding<Role, Params> {
    return {
      roles,
      laws,
      play(params, cast, actionIds): readonly IMutualRolePlay[] {
        const [a, b] = build(params, cast, actionIds);
        return [
          { role: a.role ?? roles[0], subject: cast[roles[0]], play: a },
          { role: b.role ?? roles[1], subject: cast[roles[1]], play: b },
        ];
      },
    };
  }

  export const mutuals = {
    hug: pair<"one" | "other", DuetParams>(["one", "other"], ["touch"], (p, cast, ids) =>
      AutoMovieMotionHumanSocial.hug({
        ...p,
        first: { performer: cast.one, action: ids.one },
        second: { performer: cast.other, action: ids.other },
      }),
    ),
    shoulderClasp: pair<"one" | "other", DuetParams>(["one", "other"], ["touch"], (p, cast, ids) =>
      AutoMovieMotionHumanSocial.shoulderClasp({
        ...p,
        first: { performer: cast.one, action: ids.one },
        second: { performer: cast.other, action: ids.other },
      }),
    ),
    fistBump: pair<"initiator" | "responder", BumpParams>(
      ["initiator", "responder"],
      ["fistBump"],
      (p, cast, ids) => {
        const { sides, ...rest } = p;
        return AutoMovieMotionHumanSocial.bump({
          ...rest,
          participants: [
            { performer: cast.initiator, action: ids.initiator, side: sides.initiator, role: "initiator" },
            { performer: cast.responder, action: ids.responder, side: sides.responder, role: "responder" },
          ],
        });
      },
    ),
    toast: pair<"host" | "guest", ToastParams>(["host", "guest"], ["highFive"], (p, cast, ids) => {
      const { sides, glasses, ...rest } = p;
      return AutoMovieMotionHumanSocial.toast({
        ...rest,
        participants: [
          {
            performer: cast.host,
            action: ids.host,
            side: sides.host,
            ...(glasses?.host === undefined ? {} : { glass: glasses.host }),
            role: "initiator",
          },
          {
            performer: cast.guest,
            action: ids.guest,
            side: sides.guest,
            ...(glasses?.guest === undefined ? {} : { glass: glasses.guest }),
            role: "responder",
          },
        ],
      });
    }),
    toastOfFour: {
      roles: ["host", "guest", "third", "fourth"] as const,
      laws: ["highFive"],
      play(
        p: ToastOfFourParams,
        cast: Readonly<Record<"host" | "guest" | "third" | "fourth", string>>,
        ids: Readonly<Record<"host" | "guest" | "third" | "fourth", string>>,
      ): readonly IMutualRolePlay[] {
        const { sides, glasses, first, second, ...rest } = p;
        const plays = AutoMovieMotionHumanSocial.toastOfFour({
          ...rest,
          first: {
            ...first,
            participants: [
              {
                performer: cast.host,
                action: ids.host,
                side: sides.host,
                ...(glasses?.host === undefined ? {} : { glass: glasses.host }),
                role: "initiator",
              },
              {
                performer: cast.guest,
                action: ids.guest,
                side: sides.guest,
                ...(glasses?.guest === undefined ? {} : { glass: glasses.guest }),
                role: "responder",
              },
            ],
          },
          second: {
            ...second,
            participants: [
              {
                performer: cast.third,
                action: ids.third,
                side: sides.third,
                ...(glasses?.third === undefined ? {} : { glass: glasses.third }),
                role: "initiator",
              },
              {
                performer: cast.fourth,
                action: ids.fourth,
                side: sides.fourth,
                ...(glasses?.fourth === undefined ? {} : { glass: glasses.fourth }),
                role: "responder",
              },
            ],
          },
        });
        const names = ["host", "guest", "third", "fourth"] as const;
        return names.map((role, index) => ({
          role,
          subject: cast[role],
          play: plays[index]!,
        }));
      },
    } satisfies IMutualBinding<"host" | "guest" | "third" | "fourth", ToastOfFourParams>,
    rockPaperScissors: pair<"one" | "other", RpsParams>(["one", "other"], ["rockPaperScissors"], ({ players, ...p }, cast, ids) =>
      AutoMovieMotionHumanSocial.rockPaperScissors({
        ...p,
        first: { performer: cast.one, action: ids.one, ...players.one },
        second: { performer: cast.other, action: ids.other, ...players.other },
      }),
    ),
    armWrestle: pair<"one" | "other", ArmWrestleParams>(["one", "other"], ["armWrestleRole"], (p, cast, ids) => {
      const first = { performer: cast.one, action: ids.one };
      const second = { performer: cast.other, action: ids.other };
      return p.reversals.length === 0 && p.sway === 0
        ? AutoMovieMotionHumanSocial.armWrestle({ ...p, sway: 0, reversals: [], first, second })
        : AutoMovieMotionHumanSocial.armWrestle({
            ...p,
            reversals: p.reversals as readonly [
              AutoMovieMotionHumanSocial.IReversal,
              ...AutoMovieMotionHumanSocial.IReversal[],
            ],
            first,
            second,
          });
    }),
    thumbWrestle: pair<"one" | "other", ThumbWrestleParams>(["one", "other"], ["handshake"], (p, cast, ids) =>
      AutoMovieMotionHumanSocial.thumbWrestle({
        ...p,
        first: { performer: cast.one, action: ids.one },
        second: { performer: cast.other, action: ids.other },
      }),
    ),
    grappling: pair<"initiator" | "receiver", GrapplingParams>(
      ["initiator", "receiver"],
      ["grapple"],
      (p, cast, ids) =>
        AutoMovieMotionHumanSocial.grappling({
          ...p,
          first: { performer: cast.initiator, action: ids.initiator },
          second: { performer: cast.receiver, action: ids.receiver },
        }),
    ),
    carry: {
      roles: ["bearer", "borne"] as const,
      laws: ["bearing", "borne"],
      play(
        p: CarryParams,
        cast: Readonly<Record<"bearer" | "borne", string>>,
      ): readonly IMutualRolePlay[] {
        const [bearer, borne] = AutoMovieMotionHumanSocial.carry({
          ...p,
          partners: { bearer: cast.bearer, borne: cast.borne },
        });
        return [
          { role: "bearer", subject: cast.bearer, play: bearer! },
          { role: "borne", subject: cast.borne, play: borne! },
        ];
      },
    } satisfies IMutualBinding<"bearer" | "borne", CarryParams>,
    helpUp: pair<"helper" | "helped", HelpUpParams>(["helper", "helped"], ["touch"], (p, cast, ids) =>
      AutoMovieMotionHumanSocial.helpUp({
        ...p,
        helper: { performer: cast.helper, action: ids.helper },
        helped: { performer: cast.helped, action: ids.helped },
      }),
    ),
    supportWalk: {
      roles: ["helped", "helper", "second"] as const,
      laws: ["supportedWalk", "supportingWalk"],
      play(
        p: SupportWalkParams,
        cast: Readonly<Record<"helped" | "helper" | "second", string>>,
        ids: Readonly<Record<"helped" | "helper" | "second", string>>,
      ): readonly IMutualRolePlay[] {
        const [helped, helper, second] = AutoMovieMotionHumanSocial.supportWalk({
          ...p,
          helped: { performer: cast.helped, action: ids.helped },
          helper: { performer: cast.helper, action: ids.helper },
          second: { performer: cast.second, action: ids.second },
        });
        return [
          { role: "helped", subject: cast.helped, play: helped },
          { role: "helper", subject: cast.helper, play: helper },
          { role: "second", subject: cast.second, play: second },
        ];
      },
    } satisfies IMutualBinding<"helped" | "helper" | "second", SupportWalkParams>,
    assistedTransfer: {
      roles: ["helper", "helped"] as const,
      laws: ["assistedTransferBody"],
      play(
        p: AutoMovieMotionHumanGroup.ITransfer,
        cast: Readonly<Record<"helper" | "helped", string>>,
      ): readonly IMutualRolePlay[] {
        const plays = AutoMovieMotionHumanGroup.assistedTransfer(p, {
          helper: cast.helper,
          helped: cast.helped,
        });
        return [
          { role: "helper", subject: cast.helper, play: plays.helper },
          { role: "helped", subject: cast.helped, play: plays.helped },
        ];
      },
    } satisfies IMutualBinding<"helper" | "helped", AutoMovieMotionHumanGroup.ITransfer>,
  };

  const joined: ReadonlyMap<string, IMutualBinding<string, Record<string, unknown>>> = new Map(
    Object.entries(mutuals).map(([name, spec]) => [
      name,
      spec as IMutualBinding<string, Record<string, unknown>>,
    ]),
  );

  export function mutual(name: string): IMutualBinding<string, Record<string, unknown>> | undefined {
    return joined.get(name);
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
