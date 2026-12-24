import { AutoMovieArchetypePhone, AutoMovieArchetypeSelfieStick, AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handAt } from "./handAt";
import { handShown } from "./handShown";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { onHip } from "./onHip";
import { outAt } from "./outAt";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { turnCase } from "./turnCase";
import { withThings } from "./withThings";

/**
 * Poses for a lens at eye height three metres ahead: a model who turns the trunk out of the line,
 * one who shows all sides or walks out of the look, and selfies before a stand, with a phone in the
 * hand and with a phone on a stick.
 *
 * All places, degrees and seconds are chosen. The jacket is worn from the first second on, and a
 * turn goes on from quarter to quarter without a rest.
 */
export function showcaseCases(): readonly IStagedCase[] {
  return [
    posed("model-editorial", {
      turn: 45, back: 0.183, hips: limbs.legs({ x: 0.054, y: -0.022, z: -0.108 }), wears: { ...FACES.smirk, "head.flexion": 3 }, meets: [onHip("left")],
      also: [
        seen.past("rightShoulderTop", "leftShoulderTop", AXES.ahead, "set/posed", { least: limbs.leg(0.108) }), seen.past("rightSole", "leftSole", AXES.ahead, "set/posed", { least: limbs.leg(0.13) }),
        seen.apart("leftPalm", "leftHip", "set/posed", { most: limbs.arm(0.103) }),
      ],
    }),
    lapel("model-lapel"),
    // The hand is at the collar of what the model wears.
    withThings("showcase-model-jacket", lapel("model-jacket"), () => [jacket()], () => [
      inHand.holds("jacket", { a: onPart("jacket", "wear"), b: shifted(onPart("a", "chest"), { y: 0.16 }) }),
      seen.past(onPart("jacket", "shoulderSeamLeft"), onPart("jacket", "shoulderSeamRight"), AXES.ahead, "set/posed", { least: 0.05 }), seen.apart("leftMiddleTip", onPart("jacket", "lapelLeft"), "set/posed", { most: 0.2 }),
    ]),
    turned("turnaround", [90, 180, 270, 360], [
      seen.past("sternum", "upperBack", AXES.left, "turns/land2", { least: limbs.leg(0.108) }), seen.past("sternum", "upperBack", AXES.back, "turns/land4", { least: limbs.leg(0.108) }), seen.past("sternum", "upperBack", AXES.right, "turns/land6", { least: limbs.leg(0.108) }),
      ...looks(at("turns/land7")), smiles(at("turns/land7")),
    ]),
    // It ends with the back half to the lens and the face at rest.
    turned("turn-away", [-70, -130], [seen.past("sternum", "upperBack", AXES.right, "turns/closed", { least: limbs.leg(0.087) }), seen.past("sternum", "upperBack", AXES.back, "turns/closed", { least: limbs.leg(0.054) })]),
    beforeStand(), withPhone(), onStick(),
  ];
}

const LENS: IAutoMovieFrameReference = worldAt({ x: 0, y: 1.6, z: 3 });
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** The head turns to a place until the eyes reach it with ease, and stays on it. */
function looks(from: IAutoMovieInstantReference, toward: IAutoMovieFrameReference = LENS): readonly IAutoMovieStagingGroup[] {
  return [AutoMovieMotionReach.look({ id: "faces", location: here(), from, frame: onPart("a", "head"), axis: AXES.ahead, toward, within: 12, arrives: 0.6, lasts: null })];
}

/** A smile that comes from a moment on and stays. */
function smiles(from: IAutoMovieInstantReference): IAutoMovieStagingGroup {
  const shown = (value: number) => [{ of: "mouthSmileLeft", value }, { of: "mouthSmileRight", value }] as const;
  return AutoMovieMotionPosture.play({ id: "smiles", location: here(), from, body: "a", pace: { type: "keyed" }, keys: [{ when: 0, values: shown(0) }, { when: 0.5, values: shown(0.56) }] });
}

interface IPose {
  /** Degrees to the left by which the chest is turned. The hips go along by a third. */
  readonly turn: number;

  /** Legs by which the left foot steps back for the pose, 0 for none. */
  readonly back: number;
  readonly hips: footing.IShift;
  readonly wears: playRows.IShown;
  readonly meets?: setCase.IPosition["meets"];
  readonly hands?: setCase.IPosition["hands"];
  readonly also: readonly IAutoMovieStagingStatement[];
}

/** A pose that is taken, kept and left again: the act `set` with the moments `posed`, `kept` and `home`. */
function posed(name: string, { turn, back, hips, wears, meets = [], hands = {}, also }: IPose): IStagedCase {
  const trunk = (place: footing.IShift): readonly IAutoMovieMotionPlacing[] => [
    { frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: { x: 0, y: 0, z: 0, ...place }, facing: turn / 3, spread: { distance: 0.04, angle: 8 } },
    { frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), place: { x: place.x ?? 0, z: place.z ?? 0 }, facing: turn, spread: { distance: 0.04, angle: 6 } },
  ];
  const arms = [0, 12] as const;
  const shown = { hips: null, arms, meets, hands } as const;
  const steps: boolean = back > 0;
  const lifted = footRaised("left", limbs.legs({ y: 0.032, z: -back / 2 }));
  return setCase(`showcase-${name}`, {
    positions: [
      ...(steps ? [{ name: "loads", arrives: 0.35, hips: limbs.legs({ x: -0.065, y: -0.022 }), arms }, { name: "steps", arrives: 0.3, hips: limbs.legs({ x: -0.065, y: -0.022 }), arms, feet: [lifted] }] : []),
      { ...shown, name: "posed", arrives: steps ? 0.35 : 0.8, feet: trunk(hips) }, { ...shown, name: "kept", arrives: 1.8, feet: trunk(hips) },
      ...(steps ? [{ name: "unloads", arrives: 0.35, hips: limbs.legs({ x: -0.065, y: -0.022 }), arms }, { name: "returns", arrives: 0.3, hips: limbs.legs({ x: -0.065, y: -0.022 }), arms, feet: [lifted] }] : []),
      { name: "home", arrives: steps ? 0.35 : 0.8, hips: {}, arms: [0, 5] },
    ],
    contacts: FOOT_PARTS.flatMap((part) => [
      footing(`right${part}`, {}, { from: "begin", to: null, sets: null }),
      ...(steps ? [
        footing(`left${part}`, {}, { from: "begin", to: "loads", sets: null }), footing(`left${part}`, limbs.legs({ z: -back }), { from: "posed", to: "unloads", sets: null }), footing(`left${part}`, {}, { from: "home", to: null, sets: null }),
      ] : [footing(`left${part}`, {}, { from: "begin", to: null, sets: null })]),
    ]),
    balanced: steps ? [{ bodies: ["a"], from: "begin", to: "loads" }, { bodies: ["a"], from: "posed", to: "unloads" }, { bodies: ["a"], from: "home", to: null }] : [{ bodies: ["a"], from: "begin", to: null }],
    also: [...looks(BEGIN), playRows("wears", 0.3, [[0, still(wears)], [0.8, wears], [1.8, wears], [0.8, still(wears)]]), ...also],
  });
}

/** The left hand is at the own collar. */
function lapel(name: string): IStagedCase {
  const collar: handAt.IPlace = { ...limbs.reach(0.052, 0.172, 0.276), fingers: { x: -0.4, y: 0.9, z: 0 }, palm: AXES.back };
  return posed(name, {
    turn: -30, back: 0, hips: limbs.legs({ x: -0.032 }), wears: { ...FACES.smirk, "head.flexion": 5 }, hands: { left: { at: collar, fingers: FINGERS.pinched } },
    also: [seen.past("leftShoulderTop", "rightShoulderTop", AXES.ahead, "set/posed", { least: limbs.leg(0.054) }), seen.past("leftPalm", "abdomen", AXES.up, "set/posed", { least: limbs.arm(0.087) })],
  });
}

function jacket(): IPlacedModel {
  return inHand.placed(placeModel({
    declaration: AutoMovieArchetypeStageJacket.create({ location: here(), id: "jacket", mass: 0.46, width: 0.39, depth: 0.3, sleeveWidth: 0.19, sleeveLength: 0.04, length: 0.48, zipTravel: 0.15 }), at: { x: 0, y: 0, z: 0 },
  }));
}

/** Two steps for each turn, with both arms a little out of the way. */
function turned(name: string, degrees: readonly number[], also: readonly IAutoMovieStagingStatement[]): IStagedCase {
  const [near, far]: readonly [AutoMovieHumanSide, AutoMovieHumanSide] = degrees[0]! > 0 ? ["left", "right"] : ["right", "left"];
  const [first, ...others] = degrees.flatMap((to): readonly turnCase.IStep[] => [[near, to, 0.5], [far, to, 0.65]]);
  const open: handAt.IPlace = { ...limbs.reach(0.724, -0.552, 0.086), fingers: { x: 0.5, y: -0.85, z: 0 }, palm: { x: -0.85, y: -0.5, z: 0 } };
  return turnCase(`showcase-${name}`, { steps: [first!, ...others], hands: { left: { at: open }, right: { at: open } }, back: 0.6, also });
}

const WINK: playRows.IShown = { ...pair({ mouthSmile: 0.6 }), eyeBlinkRight: 1, cheekSquintRight: 0.7 };

/** Two fingers beside the cheek. */
const VICTORY: handAt.IPlace = { from: "head", ...limbs.reach(0.293, 0.034, 0.207), fingers: { x: 0.1, y: 1, z: 0 }, palm: AXES.ahead };

/** What the free hand and the face of a selfie do from 0.3 s on, for 0.7 s and two seconds. */
function plays(side: AutoMovieHumanSide, place: handAt.IPlace, shape: keyof typeof FINGERS, wears: playRows.IShown): readonly IAutoMovieStagingStatement[] {
  return [
    propAct.brings("shows", BEGIN, [propAct.comes(onPart("a", `${side}Palm`), handAt(side, place), 0.7, tilted(15))], 2), propAct.home(at("shows/end"), side, 0.6),
    handShown({ side, shape, from: BEGIN, arrives: 0.5, lasts: 2.2 }), playRows("wears", 0.3, [[0, still(wears)], [0.7, wears], [2, wears], [0.6, still(wears)]]),
  ];
}

function beforeStand(): IStagedCase {
  return companyCase("showcase-selfie-stand", {
    seconds: 3.9, does: () => [...looks(BEGIN), ...plays("right", VICTORY, "victory", { ...WINK, "head.abduction": -12 }), seen.past("rightPalm", "rightCheek", AXES.right, "shows/brought", { least: limbs.arm(0.069) })],
  });
}

function phone(): IPlacedModel {
  return inHand.placed(placeModel({ declaration: AutoMovieArchetypePhone.create({ location: here(), id: "phone", model: "iphone16" }), at: { x: 0, y: 0, z: 0 } }));
}

/** The front of the phone looks at the face from a place, upright. */
function shown(from: IAutoMovieVector3, arrives: number, tilt: number): IAutoMovieStagingGroup {
  const { x, y, z } = from;
  return propAct.brings("holds up", BEGIN, [propAct.comes(onPart("phone", "face"), outAt(from, { x: -x, y: 1.58 - y, z: 0.1 - z }, AXES.down), arrives, { ...propAct.nearly(tilt), turnY: { type: "bounded", least: -25, most: 25 } })], 2);
}

/** The right hand holds the phone up at arm's length while the left one waves. */
function withPhone(): IStagedCase {
  const open: handAt.IPlace = { ...limbs.reach(0.552, 0.276, 0.31), fingers: AXES.up, palm: AXES.ahead };
  const wave = (degrees: number, when: number): playRows.IRow => [when, { "leftHand.abduction": degrees }];
  const [cycle, degrees] = [2 / 3, 18];
  return companyCase("showcase-selfie-phone", {
    seconds: 3.9, things: () => [phone()],
    does: () => [
      inHand.holds("phone", barGrip.join("right", { on: onPart("phone", "selfiePinch"), radius: 0.004, hold: "firm" })), handShown({ shape: "cupped", from: STAGE_START, lasts: null }),
      shown({ x: -0.2, y: 1.68, z: 0.5 }, 0.7, 12), propAct.home(at("holds up/end"), "right", 0.6), ...looks(BEGIN, onPart("phone", "lens")), ...plays("left", open, "five", { ...FACES.grin, "head.abduction": 6 }),
      playRows("waves", 1, [wave(0, 0), ...[1, 2, 3].flatMap(() => [wave(degrees, cycle / 4), wave(-degrees, cycle / 2), wave(0, cycle / 4)])]),
      seen.apart(onPart("phone", "face"), "nose", ["holds up/brought", "holds up/end"], { least: limbs.metre(0.3) }),
    ],
  });
}

/** The left hand holds a drawn stick, in whose clamp the phone looks back. */
function onStick(): IStagedCase {
  const screen = onPart("phone", "face");
  return companyCase("showcase-selfie-stick", {
    seconds: 4.1,
    things: () => [inHand.placed(placeModel({ declaration: AutoMovieArchetypeSelfieStick.create({ location: here(), id: "stick", ...AutoMovieArchetypeSelfieStick.REFERENCE }), at: { x: 0, y: 0, z: 0 } })), phone()],
    does: () => [
      inHand.round("left", "stick", "grip", 0.014, { turn: 180 }), propAct.shapes("closes", STAGE_START, "left", FINGERS.gripped, 0.2, null), jointKept("stick", "extension", 0.5), jointKept("stick", "clampPitch", 90),
      inHand.holds("phone", { a: onPart("phone"), b: shifted(onPart("stick", "phoneMount"), undefined, turnedBy("y", -90)) }),
      shown({ x: 0.2, y: 1.9, z: 0.95 }, 0.9, 15), propAct.home(at("holds up/end"), "left", 0.7), ...looks(BEGIN, screen), ...plays("right", VICTORY, "victory", { ...WINK, "head.abduction": -12 }),
      seen.apart(screen, "nose", ["holds up/brought", "holds up/end"], { least: 0.8 }), seen.past(screen, onPart("stick", "grip"), AXES.ahead, "holds up/brought", { least: 0.4 }), seen.past("rightPalm", "rightCheek", AXES.right, "shows/brought", { least: limbs.arm(0.069) }),
    ],
  });
}
