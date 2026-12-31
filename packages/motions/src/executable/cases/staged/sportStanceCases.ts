import { AutoMovieArchetypeBaseballBat, AutoMovieArchetypeRacket } from "@automovie/archetypes";
import type { IAutoMoviePartModel, IAutoMovieQuaternion, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { v } from "../../../internal/statement/v";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { GROUND_TOP } from "./GROUND_TOP";
import { TENNIS_RACKET } from "./TENNIS_RACKET";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { footing } from "./footing";
import { hitAct } from "./hitAct";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { strideWay } from "./strideWay";

/** A player waits for a ball with a bat and with a racket, and hops into a wide stand as the other one hits. The golfer is one of `golfCases`. */
export function sportStanceCases(): readonly IStagedCase[] {
  return [batting(), waiting(), splitStep()];
}

/** The bat stands over the right shoulder, and the feet are half a metre apart. */
function batting(): IStagedCase {
  return addressed("sport-baseball-battingStance", {
    model: partModel("bat", AutoMovieArchetypeBaseballBat.part({ model: "s154", diameter: 0.064, handleDiameter: 0.025 })), grip: "primaryGrip", other: "supportGrip", radii: [0.0125, 0.0125], palmGap: 0.0325, width: 0.5, sinks: 0.07,
    place: v(-0.08, 1.3, 0.3), turn: hitAct.gripTurn(v(0.9, 0.25, 0.1), v(-0.2, 0.9, -0.3)), chest: -15,
    shows: [bodySeen.leans(onPart("bat", "primaryGrip"), onPart("bat", "face"), AXES.up, READY, { most: 45 }), bodySeen.past(onPart("bat", "primaryGrip"), "rightUpperArm", AXES.ahead, READY, { least: limbs.metre(0.05) })],
  });
}

/** The racket waits before the waist, and the left hand holds it at the throat. */
function waiting(): IStagedCase {
  return addressed("sport-racket-readyPosition", {
    model: partModel("racket", AutoMovieArchetypeRacket.part({ kind: "tennis", ...TENNIS_RACKET.sizes })),
    grip: "grip", other: "throat", radii: [TENNIS_RACKET.gripRadius, TENNIS_RACKET.throatRadius],
    palmGap: 0.026, width: 0.6, sinks: 0.1,
    place: v(0.14, 0.98, 0.3), turn: hitAct.gripTurn(v(0.94, 0, -0.33), v(0.3, 0.45, 0.85)), chest: 0,
    shows: [bodySeen.past(onPart("racket", "face"), "chest", AXES.ahead, READY, { least: limbs.metre(0.2) })],
  });
}

/** A stance with a tool that both hands hold. */
interface IAddress {
  readonly model: IAutoMoviePartModel;

  /** The site of the right hand and that of the left one, and metres from the middle line there to the palm. */
  readonly grip: string;
  readonly other: string;
  readonly radii: readonly [right: number, left: number];

  /** Greatest distance in metres from the left palm to its support when ready. */
  readonly palmGap: number;

  /** Metres between the feet, and by which the hips sink. */
  readonly width: number;
  readonly sinks: number;

  /** Where the right hand is and how the tool stands, as `bodyWish` counts, and degrees by which the chest is turned to the left. */
  readonly place: IAutoMovieVector3;
  readonly turn: IAutoMovieQuaternion;
  readonly chest: number;
  readonly shows: readonly IAutoMovieStagingStatement[];
}

/** The left foot steps aside, the tool comes to its place, and all of it stays. */
function addressed(name: string, { model, grip, other, radii: [right, left], palmGap, width, sinks, place, turn, chest, shows }: IAddress): IStagedCase {
  const [tool, support] = [onPart(model.id, grip), onPart(model.id, other)];
  return companyCase(name, {
    seconds: 3, persons: [{ id: "a", moves: true }], things: () => [inHand.loose(model)],
    does: () => [
      strideWay({ side: "left", to: limbs.metres({ x: width - 0.18 }), loads: 0.4, bears: 0.5, sinks, share: 0.5 }), inHand.round("right", model.id, grip, right),
      ...propAct.steadies("left hand closes", "left", BEGIN, barGrip.join("left", { on: support, radius: left, turn: 180 }), 0.6, null),
      propAct.keeps("comes ready", at("goes/loads"), propAct.comes(tool, bodyWish.spot("a", place, turn), at("goes/over"), propAct.within(12))), bodyWish.turns("the chest turns", "a", "chest", { at: at("goes/over"), from: at("goes/loads") }, chest),
      bodySeen.past("leftSole", "rightSole", AXES.left, READY, { least: limbs.metre(width - 0.03), most: limbs.metre(width + 0.03) }), bodySeen.apart(support, "leftPalm", READY, { most: palmGap }), bodySeen.moved("hips", "goes/still", "goes/over", { most: 0.03 - sinks }, AXES.up),
      ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, READY, 10, 80)), ...shows,
    ],
  });
}

/** A small hop off both feet, which come down farther apart, and the knees take the landing. */
function splitStep(): IStagedCase {
  const arms = [35, 65] as const;
  return setCase("sport-racket-splitStep", {
    positions: [
      { name: "low", arrives: 0.3, hips: limbs.legs({ y: -0.097, z: -0.054 }), chest: limbs.legs({ z: 0.075 }), arms }, { name: "takeoff", arrives: 0.2, hips: null, arms },
      { name: "air", arrives: FLIGHT / 2, hips: null, arms }, { name: "land", arrives: FLIGHT / 2, hips: null, arms },
      { name: "absorbed", arrives: 0.2, hips: limbs.legs({ y: -0.183, z: -0.097 }), chest: limbs.legs({ z: 0.108 }), arms, sets: "land" }, { name: "stood", arrives: 0.3, hips: limbs.legs({ y: -0.086, z: -0.032 }), chest: limbs.legs({ z: 0.065 }), arms },
    ],
    contacts: SIDES.flatMap((side) => [
      footing(`${side}Heel`, {}, { from: "begin", to: "low", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "takeoff", sets: null }),
      stanceWay.placed(side, { x: WIDER * outOf(side) }, { from: "land", to: null, sets: "takeoff" }, limbs.legOf("a")),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: "low" }, { bodies: ["a"], from: "absorbed", to: null }],
    also: [
      ...SIDES.flatMap((side) => [bodySeen.past(`${side}ToePads`, GROUND_TOP, AXES.up, "set/air", { least: limbs.leg(0.006) }), bodySeen.bent(`${side}LowerLeg`, "set/absorbed", 35, 90)]),
      bodySeen.past("leftSole", "rightSole", AXES.left, ["set/land", "set/stood"], { least: limbs.leg(0.71), most: limbs.leg(0.795) }), bodySeen.moved("hips", "set/land", "set/absorbed", { most: limbs.leg(-0.022) }, AXES.up),
    ],
  });
}

const READY: string = "goes/over";

/** Seconds in the air, and legs by which each foot comes down farther out. */
const FLIGHT: number = 0.18;
const WIDER: number = 0.28;
