import { ACCESSORY_INPUTS } from "./ACCESSORY_INPUTS";
import { AIR_INPUTS } from "./AIR_INPUTS";
import { BLADE_PROP_INPUTS } from "./BLADE_PROP_INPUTS";
import { BUILDING_INPUTS } from "./BUILDING_INPUTS";
import { CARE_INPUTS } from "./CARE_INPUTS";
import { CONTAINER_INPUTS } from "./CONTAINER_INPUTS";
import { COSTUME_INPUTS } from "./COSTUME_INPUTS";
import { DRINKWARE_INPUTS } from "./DRINKWARE_INPUTS";
import { FIREARM_SIEGE_INPUTS } from "./FIREARM_SIEGE_INPUTS";
import { FURNITURE_INPUTS } from "./FURNITURE_INPUTS";
import { INSTRUMENT_INPUTS } from "./INSTRUMENT_INPUTS";
import { KEYBOARD_INPUTS } from "./KEYBOARD_INPUTS";
import { LIGHT_INPUTS } from "./LIGHT_INPUTS";
import { LONG_TOOL_INPUTS } from "./LONG_TOOL_INPUTS";
import { MICROPHONE_INPUTS } from "./MICROPHONE_INPUTS";
import { MOBILITY_INPUTS } from "./MOBILITY_INPUTS";
import { TORCH_INPUTS } from "./TORCH_INPUTS";
import { LOAD_INPUTS } from "./LOAD_INPUTS";
import { MACHINE_INPUTS } from "./MACHINE_INPUTS";
import { MOUNTED_FIXTURE_INPUTS } from "./MOUNTED_FIXTURE_INPUTS";
import { PRAM_INPUTS } from "./PRAM_INPUTS";
import { PROJECTILE_INPUTS } from "./PROJECTILE_INPUTS";
import { SPORT_INPUTS } from "./SPORT_INPUTS";
import { STATIONERY_INPUTS } from "./STATIONERY_INPUTS";
import { TABLETOP_INPUTS } from "./TABLETOP_INPUTS";
import { TEXTILE_INPUTS } from "./TEXTILE_INPUTS";
import { TOOL_INPUTS } from "./TOOL_INPUTS";
import { WEARABLE_INPUTS } from "./WEARABLE_INPUTS";
import { WRIST_INPUTS } from "./WRIST_INPUTS";
import { GYM_INPUTS } from "./GYM_INPUTS";
import { MIRROR_INPUTS } from "./MIRROR_INPUTS";
import { PLUMBING_INPUTS } from "./PLUMBING_INPUTS";
import { SANITARY_INPUTS } from "./SANITARY_INPUTS";
import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelFigures,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { BICYCLE_INPUTS } from "./BICYCLE_INPUTS";
import { CAR_INPUTS } from "./CAR_INPUTS";
import { CART_INPUTS } from "./CART_INPUTS";
import { CART_SPECIMENS } from "./CART_SPECIMENS";
import { CHAIN_INPUTS } from "./CHAIN_INPUTS";
import { MOTORCYCLE_INPUTS } from "./MOTORCYCLE_INPUTS";
import { OBSTACLE_INPUTS } from "./OBSTACLE_INPUTS";
import { STREET_INPUTS } from "./STREET_INPUTS";
import { WATERCRAFT_INPUTS } from "./WATERCRAFT_INPUTS";
import * as animals from "../../../models/animals";
import * as architecture from "../../../models/architecture";
import * as furniture from "../../../models/furniture";
import * as gym from "../../../models/gym";
import * as music from "../../../models/music";
import * as nature from "../../../models/nature";
import * as props from "../../../models/props";
import * as siege from "../../../models/siege";
import * as sport from "../../../models/sport";
import * as vehicles from "../../../models/vehicles";
import * as weapons from "../../../models/weapons";
import type { IArchetypeFamily } from "./IArchetypeFamily";
import { isArchetypeFamily } from "./isArchetypeFamily";

/**
 * The parameters that choose each variant of a family whose variants are not
 * chosen by `kind`, and of a family that states one set of bands for every
 * variant.
 */
const VARIANTS: Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>
> = {
  AutoMovieArchetypeArmour: {
    openHelmet: { kind: "openHelmet", thickness: 0.002 },
    closedHelmet: { kind: "closedHelmet", thickness: 0.002 },
    brimmedHelmet: { kind: "brimmedHelmet", thickness: 0.002 },
    cuirass: { kind: "cuirass" },
    mail: { kind: "mail", depth: 0.28 },
    gauntlet: { kind: "gauntlet", thickness: 0.0015 },
    vambrace: { kind: "vambrace", thickness: 0.0015 },
    greave: { kind: "greave", thickness: 0.0015 },
  },
  AutoMovieArchetypeBed: byKind(FURNITURE_INPUTS.bed),
  AutoMovieArchetypeBench: { flat: GYM_INPUTS.bench, adjustable: GYM_INPUTS.adjustableBench },
  AutoMovieArchetypeCableMachine: GYM_INPUTS.cableMachine,
  AutoMovieArchetypeExerciseBall: GYM_INPUTS.exerciseBall,
  AutoMovieArchetypeFloorSlider: { disc: GYM_INPUTS.floorSlider },
  AutoMovieArchetypeFoamRoller: GYM_INPUTS.foamRoller,
  AutoMovieArchetypeBattleRope: { halves: GYM_INPUTS.battleRope },
  AutoMovieArchetypeSuspensionTrainer: { straps: GYM_INPUTS.suspensionTrainer },
  AutoMovieArchetypeWristRoller: { strap: GYM_INPUTS.wristRoller },
  AutoMovieArchetypeCurlBar: { bare: GYM_INPUTS.curlBar },
  AutoMovieArchetypeLandmine: { floor: GYM_INPUTS.landmine },
  AutoMovieArchetypeTrapBar: { raised: GYM_INPUTS.trapBar },
  AutoMovieArchetypeLegPress: { bare: GYM_INPUTS.legPress },
  AutoMovieArchetypeLeverMachine: GYM_INPUTS.leverMachine,
  AutoMovieArchetypeResistanceBand: GYM_INPUTS.resistanceBand,
  AutoMovieArchetypeWeightPlate: { solid: GYM_INPUTS.weightPlate, openings: GYM_INPUTS.gripPlate },
  AutoMovieArchetypeCareItem: CARE_INPUTS,
  AutoMovieArchetypeGlove: {
    fielder: { kind: "fielder", ...SPORT_INPUTS.fielder },
    catcher: { kind: "catcher", ...SPORT_INPUTS.catcher },
  },
  AutoMovieArchetypeGoal: {
    footballGoal: { kind: "footballGoal", ...SPORT_INPUTS.footballGoal },
    fieldHockeyGoal: { kind: "fieldHockeyGoal", ...SPORT_INPUTS.fieldHockeyGoal },
    iceHockeyGoal: { kind: "iceHockeyGoal", ...SPORT_INPUTS.iceHockeyGoal },
    lacrosseGoal: { kind: "lacrosseGoal", ...SPORT_INPUTS.lacrosseGoal },
    handballGoal: { kind: "handballGoal", ...SPORT_INPUTS.handballGoal },
    basketballHoop: { kind: "basketballHoop", ...SPORT_INPUTS.basketballHoop },
    volleyballNet: { kind: "volleyballNet", ...SPORT_INPUTS.volleyballNet },
    tennisNet: { kind: "tennisNet", ...SPORT_INPUTS.tennisNet },
  },
  AutoMovieArchetypeGolfClub: {
    driver: { kind: "driver", ...SPORT_INPUTS.driver },
    iron: { kind: "iron", ...SPORT_INPUTS.iron },
    putter: { kind: "putter", ...SPORT_INPUTS.putter },
  },
  AutoMovieArchetypeHighJump: {
    highJump: { kind: "highJump", ...SPORT_INPUTS.highJump },
    poleVault: { kind: "poleVault", ...SPORT_INPUTS.poleVault },
  },
  AutoMovieArchetypeKeyboard: {
    keyboard: { kind: "keyboard", ...KEYBOARD_INPUTS.keyboard },
    laptop: { kind: "laptop", ...KEYBOARD_INPUTS.laptop },
  },
  AutoMovieArchetypeLongTool: LONG_TOOL_INPUTS,
  AutoMovieArchetypeMobilityAid: {
    cane: MOBILITY_INPUTS.cane,
    walker: MOBILITY_INPUTS.walker,
    infusionStand: MOBILITY_INPUTS.infusionStand,
  },
  AutoMovieArchetypeParallelBars: GYM_INPUTS.parallel,
  AutoMovieArchetypePullUpBar: GYM_INPUTS.pullUpBar,
  AutoMovieArchetypeRacket: {
    tennis: { kind: "tennis", ...SPORT_INPUTS.tennis },
    badminton: { kind: "badminton", ...SPORT_INPUTS.badminton },
    squash: { kind: "squash", ...SPORT_INPUTS.squash },
    tableTennis: { kind: "tableTennis", ...SPORT_INPUTS.tableTennis },
    padel: { kind: "padel", ...SPORT_INPUTS.padel },
  },
  AutoMovieArchetypeScarf: {
    flat: { drape: "flat" },
    drapedOpen: { drape: "drapedOpen" },
    singleLoop: { drape: "singleLoop" },
    parisKnot: { drape: "parisKnot" },
  },
  AutoMovieArchetypeScenicContainer: {
    coilBasket: { kind: "coilBasket", width: 0.5, height: 0.4, depth: 0.3, mass: 1 },
    woodenFishBasket: { kind: "woodenFishBasket", width: 0.5, height: 0.4, depth: 0.3, mass: 1 },
    plankCoffer: { kind: "plankCoffer", width: 0.5, height: 0.4, depth: 0.3, mass: 1 },
    moldedCrate: { kind: "moldedCrate" },
    cargoPod: { kind: "cargoPod", width: 0.5, height: 0.4, depth: 0.3, mass: 1 },
  },
  AutoMovieArchetypeSeat: byKind(FURNITURE_INPUTS.seat),
  AutoMovieArchetypeStick: {
    iceHockey: { kind: "iceHockey", ...SPORT_INPUTS.iceHockey },
    fieldHockey: { kind: "fieldHockey", ...SPORT_INPUTS.fieldHockey },
    lacrosse: { kind: "lacrosse", ...SPORT_INPUTS.lacrosse },
    cricketBat: { kind: "cricketBat", ...SPORT_INPUTS.cricketBat },
  },
  AutoMovieArchetypeStorage: byKind(FURNITURE_INPUTS.storage),
  AutoMovieArchetypeTable: {
    dining: { kind: "dining", mass: 34 },
    desk: { kind: "desk", mass: 25, length: 1.4 },
    counter: { kind: "counter", mass: 65, length: 1.8 },
    coffee: { kind: "coffee", mass: 12, height: 0.43 },
    bar: { kind: "bar", mass: 79, length: 1.8 },
    serviceCounter: { kind: "serviceCounter", mass: 62 },
    workbench: { kind: "workbench", mass: 60 },
    pupilDesk: { kind: "pupilDesk" },
    altar: { kind: "altar", mass: 145 },
  },
  AutoMovieArchetypeTool: TOOL_INPUTS,
  AutoMovieArchetypeWearable: {
    watch: WEARABLE_INPUTS.watch,
    hat: WEARABLE_INPUTS.hat,
    spectacles: WEARABLE_INPUTS.spectacles,
    helmet: WEARABLE_INPUTS.helmet,
  },
  AutoMovieArchetypeInstrument: INSTRUMENT_INPUTS,
  AutoMovieArchetypeMicrophone: MICROPHONE_INPUTS,
  AutoMovieArchetypeLight: LIGHT_INPUTS,
  AutoMovieArchetypeBag: CONTAINER_INPUTS.bag,
  AutoMovieArchetypeBar: MOUNTED_FIXTURE_INPUTS.bar,
  AutoMovieArchetypeBoard: MOUNTED_FIXTURE_INPUTS.board,
  AutoMovieArchetypeCleaning: {
    cloth: { kind: "cloth" },
    sponge: ACCESSORY_INPUTS.cleaning.sponge,
  },
  AutoMovieArchetypeFood: {
    bread: ACCESSORY_INPUTS.food.bread,
    apple: { kind: "apple" },
    drumstick: ACCESSORY_INPUTS.food.drumstick,
  },
  AutoMovieArchetypeSmoking: {
    cigarette: { kind: "cigarette", ...ACCESSORY_INPUTS.smoking.cigarette },
    lighter: { kind: "lighter" },
  },
  AutoMovieArchetypeSwitch: MOUNTED_FIXTURE_INPUTS.switch,
  AutoMovieArchetypeVessel: CONTAINER_INPUTS.vessel,
  AutoMovieArchetypeMachine: MACHINE_INPUTS,
  AutoMovieArchetypeHolster: {
    holster: { kind: "holster", ...COSTUME_INPUTS.holster },
    scabbard: { kind: "scabbard", ...COSTUME_INPUTS.scabbard },
    sheath: { kind: "sheath", ...COSTUME_INPUTS.sheath },
    quiver: { kind: "quiver", ...COSTUME_INPUTS.quiver },
    pouch: { kind: "pouch", ...COSTUME_INPUTS.pouch },
  },
  AutoMovieArchetypeWeaponLoop: {
    belt: { kind: "belt", ...COSTUME_INPUTS.beltLoop },
    back: { kind: "back", ...COSTUME_INPUTS.backLoop },
  },
  AutoMovieArchetypeClub: {
    bat: { kind: "bat", ...SPORT_INPUTS.baseballBat },
    baton: { kind: "baton", mass: 0.55 },
  },
  AutoMovieArchetypeBow: {
    longbow: { kind: "longbow", nockHeight: 0.012 },
    recurve: { kind: "recurve", depth: 0.03, mass: 1.8, draw: 160 },
    horseBow: {
      kind: "horseBow",
      depth: 0.025,
      nockHeight: 0.012,
      riserLength: 0.25,
    },
    crossbow: { kind: "crossbow", triggerTravel: 0.01, spanning: "cranequin" },
  },
  AutoMovieArchetypeBarrel: {
    steelDrum: LOAD_INPUTS.steelDrum,
    keg: LOAD_INPUTS.keg,
  },
  AutoMovieArchetypeLoad: {
    crate: LOAD_INPUTS.crate,
    sack: LOAD_INPUTS.sack,
  },
  AutoMovieArchetypeProjectile: {
    ball: { kind: "ball", ...PROJECTILE_INPUTS.ball },
    arrow: { kind: "arrow", ...PROJECTILE_INPUTS.arrow },
    bolt: { kind: "bolt", ...PROJECTILE_INPUTS.boltNmm11461 },
    roundShot: { kind: "roundShot", ...PROJECTILE_INPUTS.roundShot },
    grenade: { kind: "grenade", ...PROJECTILE_INPUTS.grenade },
    cartridge: { kind: "cartridge", ...PROJECTILE_INPUTS.cartridge },
    stone: { kind: "stone", ...PROJECTILE_INPUTS.stone },
  },
  AutoMovieArchetypeDrinkware: DRINKWARE_INPUTS,
  AutoMovieArchetypeEarbuds: {
    earbud: { kind: "earbud", side: "left" },
    chargingCase: { kind: "chargingCase" },
  },
  AutoMovieArchetypeJewelrySmall: {
    earring: { kind: "earring", side: "left" },
    bracelet: { kind: "bracelet" },
    decorativeHairpin: { kind: "decorativeHairpin" },
  },
  AutoMovieArchetypeTray: {
    tray: { kind: "tray", ...TABLETOP_INPUTS.tray },
    basket: { kind: "basket", ...TABLETOP_INPUTS.basket },
  },
  AutoMovieArchetypeGate: {
    turnstile: BUILDING_INPUTS.turnstile,
    speedGate: BUILDING_INPUTS.speedGate,
  },
  AutoMovieArchetypeHandhold: {
    pole: BUILDING_INPUTS.pole,
    strap: BUILDING_INPUTS.strap,
  },
  AutoMovieArchetypeLadder: {
    fixed: BUILDING_INPUTS.fixedLadder,
    leaning: BUILDING_INPUTS.ladder,
  },
  // A low sill and the sash above it span the handle's whole reach range.
  AutoMovieArchetypeWindow: {
    casement: { ...BUILDING_INPUTS.casement, sillHeight: 0.3 },
    hung: BUILDING_INPUTS.hung,
    sliding: { ...BUILDING_INPUTS.sliding, sillHeight: 0.3 },
  },
  AutoMovieArchetypePoolEdge: {
    deckEdge: { kind: "deckEdge" },
    startingPlatform: { kind: "startingPlatform", gripHeight: 0.35, grip: 0.03, handRoom: 0.07 },
  },
  AutoMovieArchetypeMirror: MIRROR_INPUTS,
  AutoMovieArchetypeSanitary: SANITARY_INPUTS,
  AutoMovieArchetypeStreetFixture: byKind(STREET_INPUTS),
  AutoMovieArchetypeObstacle: byKind(OBSTACLE_INPUTS),
  AutoMovieArchetypeCart: byKind(CART_INPUTS),
  AutoMovieArchetypeCar: byKind(CAR_INPUTS),
  AutoMovieArchetypeMotorcycle: MOTORCYCLE_INPUTS,
  AutoMovieArchetypeKerb: {
    kerb: { kind: "kerb" },
    step: { kind: "step", length: 1, mass: 60 },
  },
  AutoMovieArchetypeStationery: STATIONERY_INPUTS,
  AutoMovieArchetypeCloth: TEXTILE_INPUTS.cloth,
  AutoMovieArchetypeScenicStandard: {
    banner: { kind: "banner", ...TEXTILE_INPUTS.standard },
    roundel: { kind: "roundel", ...TEXTILE_INPUTS.standard },
  },
  AutoMovieArchetypeControl: {
    lever: { kind: "lever" },
    dial: { kind: "dial" },
  },
  AutoMovieArchetypeCord: TEXTILE_INPUTS.cord,
  AutoMovieArchetypeDoor: {
    lever: { kind: "hinged", hinge: "right", hardware: "lever" },
    knob: { kind: "hinged", hinge: "right", hardware: "knob", grip: 0.055, projection: 0.065, latchTurn: 45 },
    plate: { kind: "hinged", hinge: "right", hardware: "plate", backset: 0.09 },
    sliding: { kind: "sliding", hinge: "right" },
  },
  AutoMovieArchetypeCannon: FIREARM_SIEGE_INPUTS.cannon,
  AutoMovieArchetypeLongGun: FIREARM_SIEGE_INPUTS.longGun,
  AutoMovieArchetypePolearm: BLADE_PROP_INPUTS.polearm,
  AutoMovieArchetypeShield: BLADE_PROP_INPUTS.shield,
  AutoMovieArchetypeSiegeEngine: FIREARM_SIEGE_INPUTS.siege,
  AutoMovieArchetypeSword: BLADE_PROP_INPUTS.sword,
  AutoMovieArchetypeHandgun: FIREARM_SIEGE_INPUTS.handgun,
  AutoMovieArchetypeThrowingCircle: {
    shot: { event: "shot", ...SPORT_INPUTS.throwingCircle },
    hammer: { event: "hammer", ...SPORT_INPUTS.throwingCircle },
    discus: { event: "discus", ...SPORT_INPUTS.throwingCircle },
    javelin: { event: "javelin", ...SPORT_INPUTS.throwingCircle },
  },
};

/**
 * The parameters of other forms of a family whose default form leaves some
 * dimensions unread: a saddled equine draws no harness.
 */
const ALTERNATIVES: Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>
> = Object.fromEntries(
  ["Horse", "Pony", "Mule", "Donkey"].map((name: string) => [
    `AutoMovieArchetype${name}`,
    {
      harness: { tack: "harness" },
      both: { tack: "both" },
      pack: { tack: "pack" },
    },
  ]),
);

/**
 * The dimensions each family's declaration states are records that shape no
 * part, by export name; `recordedFigures.test.ts` holds their values.
 */
const RECORDS: Readonly<Record<string, readonly string[]>> = {
  AutoMovieArchetypeBow: ["draw"],
  AutoMovieArchetypeCannon: ["ball"],
  AutoMovieArchetypeDonkey: ["tempo"],
  "AutoMovieArchetypeDoor/sliding": ["force"],
  AutoMovieArchetypeHorse: ["tempo"],
  AutoMovieArchetypeMule: ["tempo"],
  AutoMovieArchetypePony: ["tempo"],
  AutoMovieArchetypeSiegeEngine: ["armMass", "counterweight", "projectile"],
  AutoMovieArchetypeSpinningRod: ["retrieve"],
  AutoMovieArchetypeTrebuchet: ["armMass", "counterweight", "projectile"],
  AutoMovieArchetypeVaultingPole: ["rating"],
};

/** Complete only the measurements absent from a catalogue entry. */
const SPECIMENS: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  AutoMovieArchetypeAircraft: AIR_INPUTS.aircraft,
  AutoMovieArchetypeArrow: PROJECTILE_INPUTS.arrow,
  AutoMovieArchetypeAxillaryCrutch: MOBILITY_INPUTS.AxillaryCrutch,
  AutoMovieArchetypeCanoePaddle: { gripSetback: 0.24 },
  AutoMovieArchetypeCrutch: MOBILITY_INPUTS.Crutch,
  AutoMovieArchetypeCueTable: SPORT_INPUTS.cueTable,
  AutoMovieArchetypeFingerRing: { wire: 0.002, mass: 0.005 },
  AutoMovieArchetypeGroomingBrush: { mass: 0.2, backThickness: 0.02 },
  AutoMovieArchetypeHammerThrow: SPORT_INPUTS.hammerThrow,
  AutoMovieArchetypeHandcuffs: WRIST_INPUTS["700C"],
  AutoMovieArchetypeHelicopter: AIR_INPUTS.helicopter,
  AutoMovieArchetypeHurdle: SPORT_INPUTS.hurdle,
  AutoMovieArchetypeJavelin: SPORT_INPUTS.javelin,
  AutoMovieArchetypeJumpPit: SPORT_INPUTS.jumpPit,
  AutoMovieArchetypeKayakPaddle: { gripSpacing: 0.54 },
  AutoMovieArchetypeKeyRing: { keyCount: 3 },
  AutoMovieArchetypeLandingMat: SPORT_INPUTS.landingMat,
  AutoMovieArchetypeLiddedCase: {
    model: "specimen",
    width: 0.8,
    height: 0.414,
    depth: 0.414,
    wall: 0.008,
    mass: 15,
  },
  AutoMovieArchetypeLongCane: MOBILITY_INPUTS.LongCane,
  AutoMovieArchetypePoolEdge: SPORT_INPUTS.poolEdge,
  AutoMovieArchetypePram: PRAM_INPUTS,
  AutoMovieArchetypeRelayBaton: SPORT_INPUTS.relayBaton,
  AutoMovieArchetypeShuttlecock: SPORT_INPUTS.shuttlecock,
  AutoMovieArchetypeSkateboard: SPORT_INPUTS.skateboard,
  AutoMovieArchetypeStartingGate: SPORT_INPUTS.startingGate,
  AutoMovieArchetypeVaultingPole: SPORT_INPUTS.vaultingPole,
  AutoMovieArchetypeVaultingTable: SPORT_INPUTS.vaultingTable,
  AutoMovieArchetypeWaterPoloGoal: SPORT_INPUTS.waterPoloGoal,
  AutoMovieArchetypeHatch: BUILDING_INPUTS.hatch,
  AutoMovieArchetypeRamp: BUILDING_INPUTS.ramp,
  AutoMovieArchetypeSaloonDoor: BUILDING_INPUTS.saloonDoor,
  AutoMovieArchetypeStairs: BUILDING_INPUTS.stairs,
  AutoMovieArchetypeCart: { measurements: CART_SPECIMENS },
  AutoMovieArchetypeTap: PLUMBING_INPUTS.tap,
  AutoMovieArchetypeBeerTap: PLUMBING_INPUTS.beerTap,
  AutoMovieArchetypeRock: { form: "irregular", outline: "0000000000000001" },
  AutoMovieArchetypeExerciseBike: GYM_INPUTS.bike,
  AutoMovieArchetypeRowingMachine: GYM_INPUTS.rower,
  AutoMovieArchetypeJumpRope: { mass: 0.15 },
  AutoMovieArchetypeClimbingRope: GYM_INPUTS.climbingRope,
  AutoMovieArchetypeBalancePole: GYM_INPUTS.balancePole,
  AutoMovieArchetypeStilt: GYM_INPUTS.stilt,
  AutoMovieArchetypeTightrope: GYM_INPUTS.tightrope,
  AutoMovieArchetypePlyoBox: GYM_INPUTS.plyo,
  AutoMovieArchetypeRhythmicBall: GYM_INPUTS.rhythmic,
  AutoMovieArchetypeBoxingGlove: GYM_INPUTS.boxing,
  AutoMovieArchetypeRing: GYM_INPUTS.ring,
  AutoMovieArchetypeHeavyBag: GYM_INPUTS.heavyBag,
  AutoMovieArchetypeSled: GYM_INPUTS.sled,
  AutoMovieArchetypeWoodenDummy: GYM_INPUTS.woodenDummy,
  AutoMovieArchetypeTrampoline: GYM_INPUTS.trampoline,
  AutoMovieArchetypeSpringboard: GYM_INPUTS.springboard,
  AutoMovieArchetypeBalanceBeam: GYM_INPUTS.balanceBeam,
  AutoMovieArchetypeUnevenBars: GYM_INPUTS.unevenBars,
  AutoMovieArchetypeStillRings: GYM_INPUTS.rings,
  AutoMovieArchetypeRack: GYM_INPUTS.rack,
  AutoMovieArchetypeBarbell: GYM_INPUTS.barbell,
  AutoMovieArchetypeKettlebell: GYM_INPUTS.kettlebell,
  AutoMovieArchetypeBicycle: BICYCLE_INPUTS,
  AutoMovieArchetypeFish: (() => {
    const { length: _length, ...fish } = CHAIN_INPUTS.fish;
    return { ...fish, peduncle: 0.21 };
  })(),
  AutoMovieArchetypeSnake: (() => {
    const { length: _length, ...snake } = CHAIN_INPUTS.snake;
    return snake;
  })(),
  AutoMovieArchetypeElevator: { wall: 0.05, leaf: 0.03, mass: 750 },
  AutoMovieArchetypeEscalator: {
    rise: 4, incline: 30, speed: 0.5, mass: 7500, plate: 0.05, landing: 1, railOffset: 0.1, railDiameter: 0.08,
  },
  AutoMovieArchetypeMovingWalkway: {
    mass: 7500, plate: 0.05, landing: 1, railOffset: 0.1, railDiameter: 0.08,
  },
  AutoMovieArchetypeBoat: {
    measurements: WATERCRAFT_INPUTS.boatMeasurements,
  },
  AutoMovieArchetypeDinghy: WATERCRAFT_INPUTS.dinghy,
  AutoMovieArchetypeTorch: TORCH_INPUTS,
  AutoMovieArchetypeWeaponRack: COSTUME_INPUTS.weaponRack,
  AutoMovieArchetypeFlower: { mass: 0.00213 },
  AutoMovieArchetypeHighChair: { mass: 3.25 },
  AutoMovieArchetypeConsole: { mass: 85 },
  AutoMovieArchetypeLectern: { mass: 22.5 },
  AutoMovieArchetypeCellFront: MOUNTED_FIXTURE_INPUTS.cellFront,
  AutoMovieArchetypeTrebuchet: (() => {
    const { kind: _kind, ...trebuchet } = FIREARM_SIEGE_INPUTS.siege.trebuchet;
    return trebuchet;
  })(),
};

function byKind(inputs: Readonly<Record<string, Readonly<Record<string, unknown>>>>) {
  return Object.fromEntries(Object.entries(inputs).map(([kind, row]) => [kind, { kind, ...row }]));
}

/** Read force through the actual carried joint, separately from the frame. */
const CONSUMERS: Readonly<Record<string, IArchetypeFamily["consumers"]>> = {
  AutoMovieArchetypeDoor: (compiler, publication) => {
    if (publication.model.affordances.some(({ id }) => id === "slide")) return undefined;
    const joints = requireArchetypeFixture(compiler.model.product(publication, { type: "joints" }));
    const hinge = joints.find(({ id }) => id === "hinge")!;
    return requireArchetypeFixture(compiler.model.product(publication, {
      type: "jointResistance", joint: hinge.id, channel: hinge.axes[0]!.channel,
      site: "pull", force: publication.model.dimensions.force!,
    }));
  },
};
/**
 * Every public family of animals, architecture, nature and vehicles that builds
 * models, by its export name; a family that states its bands for each kind is
 * one entry for each kind, named `<export>/<kind>`.
 *
 * A family's own `REFERENCE` stands for the dimensions it cannot draw, such as
 * a deck's length. A family that keys `BANDS` by kind keys `REFERENCE` by kind
 * too, and one without bands may key it by variant, so no kind receives another
 * kind's dimension. A producer that needs a choice besides its kind, such as a
 * car's model, is checked by the cases that state that choice.
 */
export function listArchetypeFamilies(): Readonly<
  Record<string, IArchetypeFamily>
> {
  const listed: Record<string, IArchetypeFamily> = {};
  const exported: [string, unknown][] = Object.entries({
    ...animals,
    ...architecture,
    ...furniture,
    ...gym,
    ...music,
    ...nature,
    ...props,
    ...siege,
    ...sport,
    ...vehicles,
    ...weapons,
  }).sort(([a], [b]): number => a.localeCompare(b));
  for (const [name, value] of exported) {
    if (!isArchetypeFamily(value)) continue;
    const reference: Readonly<Record<string, unknown>> | undefined = (
      value as { REFERENCE?: Readonly<Record<string, unknown>> }
    ).REFERENCE;
    const bands: Record<string, unknown> = value.BANDS;
    const nested: boolean = !Object.values(bands).every(isBand);
    const choices: Readonly<Record<string, Readonly<Record<string, unknown>>>> =
      VARIANTS[name] ??
      (nested
        ? Object.fromEntries(
            Object.keys(bands).map((kind: string) => [kind, { kind }]),
          )
        : {});
    if (Object.keys(choices).length === 0) {
      const base: Record<string, unknown> = { ...reference, ...SPECIMENS[name] };
      listed[name] = {
        create: (params, seed) => value.create({ location: { file: "src/executable/cases/internal/listArchetypeFamilies.ts", line: 182, column: 35 },  ...base, ...params }, seed),
        alternatives: alternativesOf(name, value, base),
        consumers: CONSUMERS[name],
        records: RECORDS[name],
        BANDS: normalizeBands(bands),
      };
      continue;
    }
    for (const [key, choice] of Object.entries(choices)) {
      const own: unknown = reference?.[key];
      const base: Record<string, unknown> = {
        ...((nested || typeof own === "object" ? own : reference) as Record<string, unknown> | undefined),
        ...SPECIMENS[name],
      };
      listed[`${name}/${key}`] = {
        create: (params, seed) =>
          value.create({ location: { file: "src/executable/cases/internal/listArchetypeFamilies.ts", line: 193, column: 11 },  ...base, ...choice, ...params }, seed),
        alternatives: modelFormsOf(value, key, { ...base, ...choice }),
        excludes: (form, dimension, figure) => {
          // Read shafts settle a cart's gap behind the horse, so a model that
          // has them refuses a stated one.
          const shafts = (
            value as { MODELS?: { shafts?: Record<string, unknown> } }
          ).MODELS?.shafts?.[form];
          if (dimension === "clearance" && shafts !== undefined) return true;
          const range = (
            value as {
              MODELS?: {
                ranges?: Record<
                  string,
                  Record<string, { minimum: number; maximum: number }>
                >;
              };
            }
          ).MODELS?.ranges?.[form]?.[dimension];
          return (
            range !== undefined &&
            (figure < range.minimum || range.maximum < figure)
          );
        },
        consumers: CONSUMERS[name],
        records: RECORDS[`${name}/${key}`] ?? RECORDS[name],
        BANDS: normalizeBands(
          (nested ? bands[key] : bands) as Record<string, unknown>,
        ),
      };
    }
  }
  return listed;
}

/**
 * One form for each read model of a kind whose family states its models'
 * figures (`MODELS.figures`): a model leaves free the dimensions its figures do
 * not give, so each dimension's bounds are checked where some model leaves it
 * free.
 */
function modelFormsOf(
  family: {
    create: (
      params?: Record<string, unknown>,
      seed?: number,
    ) => IAutoMovieModelDeclaration;
  },
  kind: string,
  base: Record<string, unknown>,
): IArchetypeFamily["alternatives"] {
  const models: Record<string, unknown> | undefined = (
    family as {
      MODELS?: { figures?: Record<string, Record<string, unknown>> };
    }
  ).MODELS?.figures?.[kind];
  if (models === undefined) return undefined;
  return Object.fromEntries(
    Object.keys(models).map((model: string) => [
      model,
      (params?: Record<string, unknown>, seed?: number) =>
        family.create({ location: { file: "src/executable/cases/internal/listArchetypeFamilies.ts", line: 254, column: 9 },  ...base, model, ...params }, seed),
    ]),
  );
}

function alternativesOf(
  name: string,
  family: {
    create: (
      params?: Record<string, unknown>,
      seed?: number,
    ) => IAutoMovieModelDeclaration;
  },
  base: Record<string, unknown>,
): IArchetypeFamily["alternatives"] {
  const forms = ALTERNATIVES[name];
  if (forms === undefined) return undefined;
  return Object.fromEntries(
    Object.entries(forms).map(([form, choice]) => [
      form,
      (params?: Record<string, unknown>, seed?: number) =>
        family.create({ location: { file: "src/executable/cases/internal/listArchetypeFamilies.ts", line: 275, column: 9 },  ...base, ...choice, ...params }, seed),
    ]),
  );
}

function isBand(value: unknown): value is IAutoMovieModelBand | IAutoMovieModelFigures {
  return (
    typeof value === "object" &&
    value !== null &&
    (typeof (value as Partial<IAutoMovieModelBand>).minimum === "number" ||
      typeof (value as Partial<IAutoMovieModelFigures>).rows === "object")
  );
}

function normalizeBands(
  raw: Record<string, unknown>,
): Record<string, IAutoMovieModelBand> {
  const out: Record<string, IAutoMovieModelBand> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof (value as Partial<IAutoMovieModelBand>).minimum === "number") {
      out[key] = value as IAutoMovieModelBand;
      continue;
    }
    const figures = value as IAutoMovieModelFigures;
    const values: number[] = Object.values(figures.rows)
      .map(
        (
          row: Readonly<Partial<Record<string, number>>> | undefined,
        ): number | undefined => row?.[figures.dimension],
      )
      .filter((entry): entry is number => typeof entry === "number");
    out[key] = {
      minimum: figures.least ?? Math.min(...values),
      maximum: figures.most ?? Math.max(...values),
      unit: figures.unit,
      source: figures.source,
    };
  }
  return out;
}
