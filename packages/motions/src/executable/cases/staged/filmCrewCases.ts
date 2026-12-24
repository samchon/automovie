import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeProductionGear as Gear } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionCarrying } from "../../../templates/interaction/carrying/AutoMovieMotionCarrying";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { graspOf } from "./graspOf";
import { handShown } from "./handShown";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";
import { stepsTo } from "./stepsTo";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * A slate that is clapped, a microphone on a pole that goes over from one speaker to the other, on
 * the spot and on a walk, and a camera on a tripod that is swung, tipped and focused.
 *
 * All places, degrees and seconds are chosen.
 */
export function filmCrewCases(): readonly IStagedCase[] {
  return [clapped(), boomed(), boomedOnWay(), filmed()];
}

const BEGIN = at(STAGE_START.id, 0.3);

/** The stick opens, is shut in an instant, and who claps goes out under the lens, bent. */
function clapped(): IStagedCase {
  const stickOf = onPart("slate", "stickGrip");
  const goes = {
    seconds: 0.5,
    steps: [
      { side: "left", to: sole(0.2, 0.02, 45) }, { side: "right", to: sole(0.55, 0.2, 90) }, { side: "left", to: sole(1, 0.02, 90) }, { side: "right", to: sole(1.45, 0.2, 90) }, { side: "left", to: sole(1.6, 0.02, 90) },
      { side: "right", to: sole(1.6, 0.2, 90) },
    ],
  } as const satisfies Pick<stepsTo.IWay, "steps" | "seconds">;
  const lasts: number = stepsTo.lasts(goes);
  const [lowered, bends] = [5.1, { "spine.flexion": 14, "chest.flexion": 14 }] as const;
  const upright = { "spine.flexion": 0, "chest.flexion": 0 };
  return companyCase("film-crew-clapperboard", {
    seconds: lowered + lasts + 0.6, persons: [{ id: "a", moves: true }],
    things: () => [inHand.placed(placeModel({ declaration: Gear.create({ location: here(), id: "slate", kind: "clapperboard", ...Gear.REFERENCE.clapperboard }), at: { x: 0, y: 0, z: 0 } }))],
    does: () => [
      standsUntil("a", at("goes out/begin")), inHand.round("right", "slate", "slateGrip", 0.004), handShown({ shape: "pinched", from: STAGE_START, lasts: null }),
      propAct.brings("shows", BEGIN, [comesTo(onPart("slate"), worldAt({ x: 0, y: 1.2, z: 0.42 }), 0.8)], at("claps/end")),
      AutoMovieMotionAttention.eyes({ body: "a", id: "looks", location: here(), from: BEGIN, toward: stickOf, arrives: 0.8, lasts: at("claps/end") }),
      jointKept("slate", "hinge", 0, { until: at("claps/contact") }),
      propAct.shapes("pinches", at("shows/brought"), "left", { Thumb: [20, 25, 25], Index: [40, 50, 30] }, 0.4, at("claps/end")),
      propAct.drives({ id: "claps", from: at("shows/brought"), join: barGrip.join("left", { on: stickOf, radius: 0.004 }), joint: ["slate", "hinge"], arrives: 0.5, values: [[45, 0.35], [45, 0.8], [0, 0.12]], lasts: 0.3 }),
      jointKept("slate", "hinge", 0, { from: at("claps/end") }), propAct.home(at("claps/end"), "left"),
      propAct.keeps("lowers", at("claps/end"), comesTo(onPart("slate"), shifted(onPart("a", "chest"), { x: -0.12, y: -0.4, z: 0.32 }), 0.5)),
      stepsTo({ id: "goes out", from: at(STAGE_START.id, lowered), ...goes }), playRows("bends", lowered - 0.3, [[0, upright], [0.5, bends], [lasts - 0.7, bends], [0.7, upright]]),
      promised("the stick opens", here(), at("claps/value0"), { type: "distance", from: held(stickOf, at("claps/contact")), to: stickOf, along: AXES.up }, { least: 0.15 }),
      seen.moved("sternum", "goes out/begin", "goes out/end", { least: limbs.leg(1.398) }, AXES.left), seen.moved("crown", "goes out/begin", "goes out/land3", { most: limbs.leg(-0.054) }, AXES.up),
    ],
  });
}

/** A sole on the ground with its toes turned to the left. */
function sole(x: number, z: number, degrees: number): IAutoMovieFrameOffset {
  return shifted(worldAt({ x, y: 0, z }), undefined, turnedBy("y", degrees));
}

const { boomPole } = Gear.REFERENCE;
const POLE: number = boomPole.diameter / 2;

function pole(at_: IAutoMovieVector3, turned: number = 0) {
  return placeModel({ declaration: Gear.create({ location: here(), id: "boom", kind: "boomPole", ...boomPole }), at: at_, facing: turned });
}

/** The right hand has the end of the pole and the left one its middle. */
function has(side: AutoMovieHumanSide) {
  return barGrip.join(side, { on: onPart("boom", side === "right" ? "lowerGrip" : "upperGrip"), radius: POLE, turn: side === "right" ? 180 : 0 });
}

/** The pole with its middle at a place, pointing at a mouth. */
function aimed(place: IAutoMovieVector3, mouth: IAutoMovieVector3): IAutoMovieFrameOffset {
  const [x, y, z] = [mouth.x - place.x, mouth.y - place.y, mouth.z - place.z];
  // The microphone is at the end of +X, so +Z is level and square to the way there.
  const far: number = x * x + z * z;
  return outAt(place, { x: -x * y, y: far, z: -z * y }, { x: -z, y: 0, z: x });
}

/** Two who speak, a metre apart, 2.3 m ahead. */
const SPEAKERS: readonly IAutoMovieVector3[] = [{ x: 0.5, y: 1.5, z: 2.3 }, { x: -0.5, y: 1.5, z: 2.3 }];

/** The capsule stays over what the lens sees, and is near who speaks. */
function heard(name: string, mouth: IAutoMovieVector3) {
  const capsule = onPart("boom", "micCapsule");
  return [seen.past(capsule, onPart("ground", "top"), AXES.up, name, { least: 1.75 }), seen.apart(capsule, worldAt(mouth), name, { most: 1.8 })];
}

/** The pole is taken off a bench, raised over the head, and goes over to the second speaker. */
function boomed(): IStagedCase {
  const [near, far] = SPEAKERS as readonly [IAutoMovieVector3, IAutoMovieVector3];
  const lies: IAutoMovieVector3 = { x: 0.15, y: 0.9, z: 0.45 };
  const middle: IAutoMovieVector3 = { x: 0, y: 2, z: 0.24 };
  const boom = onPart("boom");
  const grip = (side: AutoMovieHumanSide) => ({ grip: has(side), closes: graspOf({ side, on: "boom" }) });
  return companyCase("film-crew-boom-stand", {
    seconds: 7.6, boxes: [tableAt(lies, { x: 0.6, z: 0.12 })], things: () => [pole(lies)],
    does: () => [
      AutoMovieMotionCarrying.lift({
        id: "takes", location: here(), from: BEGIN, support: { a: tableAt.spot(), b: facing(boom), clear: 0.05 }, ...grip("right"), others: [grip("left")], arrives: 0.8, loads: 0.2, holds: null,
        carry: comesTo(boom, shifted(worldAt({ x: 0.05, y: 1.35, z: 0.4 }), undefined, turnedBy("y", -45)), 0.8), stays: 0, stance: UNSTATED,
      }),
      propAct.brings("first", at("takes/end"), [comesTo(boom, aimed(middle, near), 0.9)], 1.4), propAct.brings("second", at("first/end"), [comesTo(boom, aimed(middle, far), 0.8)], 1.6),
      ...heard("first/brought", near), ...heard("second/brought", far),
      promised("it goes over", here(), at("second/brought"), { type: "distance", from: held(onPart("boom", "micCapsule"), at("first/end")), to: onPart("boom", "micCapsule"), along: AXES.right }, { least: 0.25 }),
    ],
  });
}

/** Who has the pole over the head goes along past both speakers. */
function boomedOnWay(): IStagedCase {
  const [near, far] = SPEAKERS as readonly [IAutoMovieVector3, IAutoMovieVector3];
  const walk = { step: 0.4, steps: 5, seconds: 0.6 } as const;
  const gone = (metres: number): IAutoMovieVector3 => ({ x: 0.7 - metres, y: 2, z: 0.24 });
  return companyCase("film-crew-boom-walk", {
    seconds: 0.6 + goesAlong.lasts(walk) + 0.8, persons: [{ id: "a", at: { x: 0.7, y: 0, z: 0 }, facing: -90, moves: true }], things: () => [inHand.placed(pole({ x: 0, y: 0, z: 0 }))],
    does: () => [
      inHand.holds("boom", has("right")), AutoMovieMotionContact.hold({ ...has("left"), id: "left holds", location: here(), from: STAGE_START, lead: 0, lasts: null, stance: UNSTATED }),
      ...SIDES.map((side) => handShown({ side, shape: "gripped", from: STAGE_START, lasts: null })),
      propAct.leads("aims", STAGE_START, onPart("boom"), [[aimed(gone(0), near), 0], [aimed(gone(0.45), near), 1.7], [aimed(gone(1.4), far), 1.7]]),
      standsUntil("a", at("walks/begin")), goesAlong({ id: "walks", from: at(STAGE_START.id, 0.6), ...walk }),
      ...heard("aims/arrival1", near), ...heard("aims/arrival2", far), seen.moved("sternum", "walks/begin", "walks/end", { least: limbs.leg(1.398) }, AXES.right),
    ],
  });
}

/** The left hand leads the camera at its bar, the right one turns the ring, and the brow stays before the finder. */
function filmed(): IStagedCase {
  const [comes, found, stays, followed] = [0.8, 1.4, 0.8, 2.4];
  const works = found + stays + followed + stays;
  const over = at("focuses/end");
  const [bar, finder] = [onPart("rig", "panHandle"), onPart("rig", "viewfinder")];
  const turned = (pan: number, tilt: number) => [{ of: "pan", value: pan }, { of: "tilt", value: tilt }] as const;
  const swings = (from: string, to: string, along: IAutoMovieVector3, least: number) => promised(`the bar goes along ${along.x} ${along.y} until ${to.split("/")[1]}`, here(), at(to), { type: "distance", from: held(bar, at(from)), to: bar, along }, { least });
  return companyCase("film-crew-tripod-camera", {
    seconds: 0.3 + comes + works + 0.8 + 0.4,
    things: () => [placeModel({
      // A short body and lens, so that one arm reaches the bar and the other one the ring.
      declaration: Gear.create({ location: here(), id: "rig", kind: "tripodCameraRig", ...Gear.REFERENCE.tripodCameraRig, cameraDepth: 0.2, lensLength: 0.16, handleLength: 0.25 }), at: { x: 0.06, y: 0, z: 0.45 }, fixed: true,
    })],
    does: () => [
      AutoMovieMotionContact.hold({ ...barGrip.join("left", { on: bar, radius: 0.016 }), id: "leads", location: here(), from: BEGIN, arrives: comes, lasts: over, stance: UNSTATED }),
      handShown({ side: "left", shape: "gripped", from: at("leads/contact"), lasts: over }), handShown({ shape: "cupped", from: BEGIN, arrives: comes, lasts: over }),
      AutoMovieMotionPosture.play({
        id: "swings", location: here(), from: STAGE_START, body: "rig", pace: { type: "keyed" },
        keys: [{ when: 0, values: turned(0, 0) }, { when: 0.3 + comes, values: turned(0, 0) }, { when: found, values: turned(15, 12) }, { when: stays, values: turned(15, 12) }, { when: followed, values: turned(-15, 0) }],
      }),
      propAct.drives({ id: "focuses", from: BEGIN, join: barGrip.join("right", { on: onPart("rig", "focusGrip"), radius: 0.053 }), joint: ["rig", "focusRing"], arrives: comes, values: [[40, found], [40, stays], [-30, followed]], lasts: stays }),
      propAct.brings("watches", BEGIN, [propAct.comes(onPart("a", "forehead"), facing(shifted(finder, { y: 0.09, z: 0.07 })), comes, tilted(35))], over),
      propAct.home(over, "left", 0.8), propAct.home(over, "right", 0.8),
      // The bar points back from the head, so it goes to the right as the camera turns left, and up as the lens goes down.
      swings("swings/key1", "swings/key2", AXES.right, 0.06), swings("swings/key3", "swings/key4", AXES.left, 0.12), swings("swings/key1", "swings/key2", AXES.up, 0.03), swings("swings/key3", "swings/key4", AXES.down, 0.03),
      seen.apart(finder, "forehead", ["watches/brought", "watches/end"], { most: 0.13 }),
    ],
  });
}
