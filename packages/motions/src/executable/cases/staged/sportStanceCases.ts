import { AutoMovieArchetypeBaseballBat, AutoMovieArchetypeRacket } from "@automovie/archetypes";
import type { IAutoMovieDirections, IAutoMovieModelDeclaration, IAutoMovieQuaternion, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { v } from "../../../internal/statement/v";
import { bounded } from "../../../internal/statement/bounded";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { footing } from "./footing";
import { hitAct } from "./hitAct";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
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
    model: AutoMovieArchetypeBaseballBat.create({ location: here(), id: "bat", model: "s154", diameter: 0.064, handleDiameter: 0.025 }, 1), grip: "primaryGrip", other: "supportGrip", radii: [0.0125, 0.0125], width: 0.5, sinks: 0.07,
    place: v(-0.08, 1.3, 0.3), turn: hitAct.gripTurn(v(0.9, 0.25, 0.1), v(-0.2, 0.9, -0.3)), chest: -15,
    shows: [seen.leans(onPart("bat", "primaryGrip"), onPart("bat", "face"), AXES.up, READY, { most: 45 }), seen.past(onPart("bat", "primaryGrip"), "rightUpperArm", AXES.ahead, READY, { least: limbs.metre(0.05) })],
  });
}

/** The racket waits before the waist, and the left hand holds it at the throat. */
function waiting(): IStagedCase {
  return addressed("sport-racket-readyPosition", {
    model: AutoMovieArchetypeRacket.create({ location: here(), id: "racket", kind: "tennis", thickness: 0.024, handleLength: 0.185, neckRadius: 0.009, rimWidth: 0.011 }, 1), grip: "grip", other: "throat", radii: [0.016, 0.006], width: 0.6, sinks: 0.1,
    place: v(0.14, 0.98, 0.3), turn: hitAct.gripTurn(v(0.94, 0, -0.33), v(0.3, 0.45, 0.85)), chest: 0,
    shows: [seen.past(onPart("racket", "face"), "chest", AXES.ahead, READY, { least: limbs.metre(0.2) })],
  });
}

/** A stance with a tool that both hands hold. */
interface IAddress {
  readonly model: IAutoMovieModelDeclaration;

  /** The site of the right hand and that of the left one, and metres from the middle line there to the palm. */
  readonly grip: string;
  readonly other: string;
  readonly radii: readonly [right: number, left: number];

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
function addressed(name: string, { model, grip, other, radii: [right, left], width, sinks, place, turn, chest, shows }: IAddress): IStagedCase {
  const [tool, support] = [onPart(model.id, grip), onPart(model.id, other)];
  return companyCase(name, {
    seconds: 3, persons: [{ id: "a", moves: true }], things: () => [inHand.placed(placeModel({ declaration: model, at: v(0, 0, 0) }))],
    does: () => [
      strideWay({ side: "left", to: limbs.metres({ x: width - 0.18 }), loads: 0.4, bears: 0.5, sinks, share: 0.5 }), inHand.round("right", model.id, grip, right),
      ...propAct.steadies("left hand closes", "left", at(STAGE_START.id, 0.3), barGrip.join("left", { on: support, radius: left, turn: 180 }), 0.6, null),
      propAct.keeps("comes ready", at("goes/loads"), propAct.comes(tool, bodyWish.spot("a", place, turn), at("goes/over"), NEARLY)), bodyWish.turns("the chest turns", "a", "chest", { at: at("goes/over"), from: at("goes/loads") }, chest),
      seen.past("leftSole", "rightSole", AXES.left, READY, { least: limbs.metre(width - 0.03), most: limbs.metre(width + 0.03) }), seen.apart(support, "leftPalm", READY, { most: left + 0.02 }), seen.moved("hips", "goes/still", "goes/over", { most: 0.03 - sinks }, AXES.up),
      ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, READY, 10, 80)), ...shows,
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
      stanceWay.placed(side, { x: side === "left" ? WIDER : -WIDER }, { from: "land", to: null, sets: "takeoff" }, limbs.legOf("a")),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: "low" }, { bodies: ["a"], from: "absorbed", to: null }],
    also: [
      ...SIDES.flatMap((side) => [seen.past(`${side}ToePads`, onPart("ground", "top"), AXES.up, "set/air", { least: limbs.leg(0.006) }), seen.bent(`${side}LowerLeg`, "set/absorbed", 35, 90)]),
      seen.past("leftSole", "rightSole", AXES.left, ["set/land", "set/stood"], { least: limbs.leg(0.71), most: limbs.leg(0.795) }), seen.moved("hips", "set/land", "set/absorbed", { most: limbs.leg(-0.022) }, AXES.up),
    ],
  });
}

const READY: string = "goes/over";

/** Seconds in the air, and legs by which each foot comes down farther out. */
const FLIGHT: number = 0.18;
const WIDER: number = 0.28;

const SOME = bounded(12);
const NEARLY: IAutoMovieDirections = { turnX: SOME, turnY: SOME, turnZ: SOME };
