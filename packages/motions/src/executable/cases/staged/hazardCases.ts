import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeBox, AutoMovieArchetypeFloorHazardPatch, AutoMovieArchetypePhone } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { SHOCKED } from "./SHOCKED";
import { barGrip } from "./barGrip";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { handAt } from "./handAt";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { slipCases } from "./slipCases";
import { stairWay } from "./stairWay";
import { stanceWay } from "./stanceWay";
import { still } from "../../../internal/expression/still";
import { walkWay } from "./walkWay";
import { wayCase } from "./wayCase";

/**
 * Slips, frights, looks around, puddles on the way and stairs with hands that hold something.
 *
 * All places, degrees and seconds are chosen. What the body does by itself is counted in its own
 * legs and arms, and ways over water and treads in metres.
 */
export function hazardCases(): readonly IStagedCase[] {
  return [
    ...slipCases(), hopped("hazard-startled-hop", { x: 0, z: -0.38, turn: 0 }), hopped("hazard-startled-hop-from", { x: -0.23, z: -0.3, turn: TURN }, true),
    ...SIDES.map(steppedBack), confused(false), confused(true),
    ...SIDES.flatMap((lead) => [strides(lead, false), strides(lead, true)]), ...SIDES.map(sidesteps),
    ...onStairs(),
  ];
}

/** The eyes go to a place first and the head follows. */
function looks(id: string, from: IAutoMovieInstantReference, toward: IAutoMovieFrameReference, arrives: number, lasts: number | null): readonly IAutoMovieStagingGroup[] {
  return [
    AutoMovieMotionAttention.eyes({ body: "a", id: `${id} eyes`, location: here(), from, toward, arrives: 0.6 * arrives, lasts: lasts === null ? null : lasts + 0.4 * arrives }),
    AutoMovieMotionReach.look({ id: `${id} head`, location: here(), from, toward, arrives, lasts, frame: onPart("a", "head"), axis: AXES.ahead, within: 18, by: ["neck", "head"].flatMap((of) => ["twist", "flexion"].map((axis) => ({ body: "a", of, axis }))) }),
  ];
}

/** The eyes of the person look at a place at a moment. */
function watches(id: string, toward: IAutoMovieFrameReference, when: string): readonly IAutoMovieStagingStatement[] {
  return SIDES.map((side) => promised(`the ${side} eye is on ${id}`, here(), at(when), {
    type: "angle", a: onPart("a", `${side}Eye`), axisA: AXES.ahead, b: { type: "aimed", from: onPart("a", `${side}Eye`), axis: AXES.ahead, toward }, axisB: AXES.ahead,
  }, { most: 3 }));
}

/** What frightens is ahead on the left, and the degrees to the left at which it lies. */
const FRIGHT: IAutoMovieVector3 = { x: 0.9, y: 0.2, z: 1.2 };
const TURN: number = 36.87;

/** Legs by which somebody goes back, and the degrees of the turn. */
interface IRetreat {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
}

/** Both hands fly up before the chest, and the face is shocked. */
function flinches(from: IAutoMovieInstantReference, seconds: number): readonly IAutoMovieStagingStatement[] {
  const wards = (side: AutoMovieHumanSide) => propAct.comes(onPart("a", `${side}Palm`), handAt(side, { ...limbs.reach(0.3, 0.2, 0.7), fingers: AXES.up, palm: AXES.ahead }), 0.35, propAct.within(35));
  return [
    propAct.brings("throws up", from, [wards("left"), wards("right")], 0.7), ...SIDES.map((side) => propAct.passes(`${side} hand calms`, at("throws up/end"), [
      propAct.comes(onPart("a", `${side}Palm`), handAt(side, { ...limbs.reach(0.41, -0.62, 0.09), fingers: AXES.down, palm: AXES.right }), 0.7, propAct.within(50)),
    ])),
    playRows("fright", seconds, [[0, still(SHOCKED)], [0.15, SHOCKED], [1.1, SHOCKED], [0.6, still(SHOCKED)]]),
    ...SIDES.map((side) => seen.past(`${side}Palm`, "abdomen", seen.UP, "throws up/brought", { least: limbs.arm(0.09) })),
  ];
}

/** Off both feet at once and back, away from what may be seen there. */
function hopped(name: string, { x, z, turn }: IRetreat, sees: boolean = false): IStagedCase {
  const hips = (share: number, y: number, ahead: number = 0): IAutoMovieMotionPlacing =>
    ({ frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: limbs.legs({ x: share * x, y, z: share * z + ahead }), facing: share * turn, spread: { distance: 0.05, angle: 10 } });
  const landed = (side: AutoMovieHumanSide) => walkWay.foothold(side, { x, z, turn }, { from: "landed", to: null, sets: "leap" }, { by: "leg" });
  const place: IAutoMovieFrameReference = worldAt(FRIGHT);
  return companyCase(name, {
    seconds: 3.1, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "goes", location: here(), from: STAGE_START,
        beats: [
          beat("still", 0.3), beat("loaded", 0.16, { root: hips(0, -0.11, -0.03), sets: "still" }), beat("leap", 0.14), beat("landed", 0.18),
          beat("backed", 0.22, { root: hips(1, -0.15, -0.02), sets: "landed" }), beat("calming", 0.9, { root: hips(1, -0.05) }), beat("calm", 0.7, { root: hips(1, 0) }),
        ],
        contacts: [...SIDES.map((side) => stanceWay.placed(side, {}, { from: "begin", to: "leap", sets: null })), ...SIDES.map(landed)],
        balanced: [{ bodies: ["a"], from: "begin", to: "still" }, { bodies: ["a"], from: "calming", to: null }],
      }),
      ...flinches(at("goes/still"), 0.3), ...(sees ? [...looks("fright", at("goes/still"), place, 0.45, null), ...watches("the fright", place, "goes/calming")] : []),
      ...SIDES.map((side) => promised(`the ${side} sole is in the air`, here(), at("goes/leap", 0.09), { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${side}Sole`), along: seen.UP }, { least: 0.01 })),
      seen.moved(onPart("a"), "goes/still", "goes/calm", { least: limbs.leg(0.32), most: limbs.leg(0.43) }),
    ],
  });
}

/** One foot after the other steps back from what is seen. */
function steppedBack(lead: AutoMovieHumanSide): IStagedCase {
  const place = { x: -0.26, z: -0.34, turn: TURN };
  const toward: IAutoMovieFrameReference = worldAt(FRIGHT);
  return wayCase(`hazard-startled-step-${lead}`, {
    rest: 1.8, goes: wayCase.walks({ steps: [{ ...place, side: lead }, { ...place, side: lead === "left" ? "right" : "left" }], by: "leg", seconds: 0.32, loads: 0.12, leans: -0.045, arms: null }),
    also: () => [
      ...flinches(at("goes/still"), 0.3), ...looks("fright", at("goes/still"), toward, 0.45, null), ...watches("the fright", toward, "goes/land2"),
      seen.moved(`${lead}Sole`, "goes/still", "goes/land1", { least: limbs.leg(0.32) }), seen.moved(`${lead === "left" ? "right" : "left"}Sole`, "goes/still", "goes/land1", { most: 0.04 }),
    ],
  });
}

/** Looks to the left, to the right and behind, the last one with the trunk, and may ask with open palms. */
function confused(asks: boolean): IStagedCase {
  // Two metres away, as high as the chest.
  const around = (degrees: number): IAutoMovieFrameReference => shifted(held(onPart("a", "chest"), STAGE_START), { x: 2 * Math.sin((degrees * Math.PI) / 180), z: 2 * Math.cos((degrees * Math.PI) / 180) });
  const rows = [["left", 50, 0.4], ["right", -50, 1.9], ["behind", -105, 3.5]] as const;
  const [turned, straight] = [{ "spine.twist": -18, "chest.twist": -30 }, { "spine.twist": 0, "chest.twist": 0 }];
  const puzzled: playRows.IShown = { browDownLeft: 0.45, browDownRight: 0.1, browInnerUp: 0.4, mouthPressLeft: 0.25, mouthPressRight: 0.25 };
  const opens = (side: AutoMovieHumanSide) => propAct.comes(onPart("a", `${side}Palm`), handAt(side, { ...limbs.reach(0.72, -0.17, 0.47), fingers: { x: 0.6, y: 0, z: 0.8 }, palm: AXES.up }), 0.5, propAct.within(30));
  return companyCase(`hazard-confused-${asks ? "asking" : "plain"}`, {
    seconds: asks ? 7.6 : 6,
    does: () => [
      ...rows.flatMap(([side, degrees, second]) => [...looks(side, at(STAGE_START.id, second), around(degrees), 0.6, 0.7), ...watches(side, around(degrees), `${side} head/arrival`)]),
      playRows("turns", 3.4, [[0, straight], [0.7, turned], [0.8, turned], [0.7, straight]]), playRows("puzzled", 0.3, [[0, still(puzzled)], [0.4, puzzled], [4.5, puzzled], [0.5, still(puzzled)]]),
      seen.past("leftUpperArm", "rightUpperArm", seen.AHEAD, "behind head/arrival", { least: limbs.arm(0.26) }),
      ...(asks ? [
        propAct.brings("asks", at(STAGE_START.id, 5.4), [opens("left"), opens("right")], 0.7), ...SIDES.map((side) => propAct.home(at("asks/end"), side, 0.6)),
        seen.apart("leftPalm", "rightPalm", "asks/brought", { least: limbs.arm(1.03) }),
      ] : []),
    ],
  });
}

function puddle(z: number, half: number, along: number): IPlacedModel {
  return inHand.lying(AutoMovieArchetypeFloorHazardPatch.create({
    ...AutoMovieArchetypeFloorHazardPatch.REFERENCE.puddle, kind: "puddle", id: "puddle", location: here(), footprint: [{ x: -half, z: -along }, { x: half, z: -along }, { x: half, z: along }, { x: -half, z: along }],
  }), { at: { x: 0, y: 0, z }, fixed: true });
}

/** One long stride over half a metre of water, from two short steps or out of a walk, and on. */
function strides(lead: AutoMovieHumanSide, walks: boolean): IStagedCase {
  const other: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const [middle, half] = [walks ? 3.1 : 1.1, 0.25];
  const near: readonly number[] = walks ? [0.45, 1, 1.55, 2.1, middle - 0.5] : [0.28, middle - 0.5];
  const far: readonly number[] = [middle + 0.48, middle + 1, middle + 1.55, middle + 2.05, middle + 2.5, middle + 2.5];
  const planted: number = near.length;
  const steps = [...near, ...far].map((z, index): walkWay.IStep => ({ z, side: (index - planted) % 2 === 0 ? lead : other, ...(index === planted ? { lifts: 0.215, seconds: 0.75 } : {}) }));
  const water: IAutoMovieFrameReference = onPart("puddle", "center");
  const looksFor: number = walkWay.lasts({ steps: steps.slice(0, planted), seconds: 0.6 });
  return wayCase(`hazard-leap-over-${lead}${walks ? "-after-walk" : ""}`, {
    goes: wayCase.walks({ steps, by: "scene", seconds: 0.6 }), things: () => [puddle(middle, 0.4, half)],
    also: () => [
      ...looks("water", at(STAGE_START.id, looksFor - 0.9), water, 0.4, 0.5), ...watches("the water", water, "water head/arrival"),
      // The middle of a sole stays half a foot away from the water.
      seen.past(worldAt({ x: 0, y: 0, z: middle - half }), `${other}Sole`, seen.AHEAD, `goes/land${planted}`, { least: 0.13 }),
      ...([[lead, planted + 1], [other, planted + 2]] as const).map(([side, landing]) => seen.past(`${side}Sole`, worldAt({ x: 0, y: 0, z: middle + half }), seen.AHEAD, `goes/land${landing}`, { least: 0.13 })),
      seen.past(`${lead}Sole`, onPart("ground", "top"), seen.UP, `goes/mid${planted + 1}`, { least: limbs.leg(0.16) }),
    ],
  });
}

/** Round the water on one side. The way is the author's. */
function sidesteps(side: AutoMovieHumanSide): IStagedCase {
  const out: number = side === "left" ? 0.55 : -0.55;
  const steps = walkWay.along({ points: [{ x: out, z: 1.2 }, { x: out, z: 2.4 }, { z: 3.6 }], step: 0.5, first: side, ends: 0 });
  const water: IAutoMovieFrameReference = onPart("puddle", "center");
  return wayCase(`hazard-sidestep-${side}`, {
    goes: wayCase.walks({ steps, by: "scene", seconds: 0.6 }), things: () => [puddle(1.8, 0.3, 0.3)],
    also: () => [
      ...looks("water", at(STAGE_START.id, 0.4), water, 0.4, 0.7), ...watches("the water", water, "water head/arrival"),
      ...SIDES.map((foot) => promised(`the ${foot} foot stays out of it`, here(), during(at("goes/begin"), null), { type: "distance", from: water, to: onPart("a", `${foot}Sole`) }, { least: 0.38 })),
    ],
  });
}

/** Up and down a flight with a hand on the rail, a box between both hands, or a phone that is read. */
function onStairs(): readonly IStagedCase[] {
  const goes = (name: string, down: boolean, shown: Partial<wayCase.IShown> & { readonly leans?: number; readonly carries?: readonly string[] }): IStagedCase => {
    const { leans, carries = [], things = () => [], ...more } = shown;
    const climb = stairWay.climb({ down });
    return wayCase(`hazard-stairs-${name}`, {
      ...more, things: (person) => [stairWay.flight(down), ...things(person)], ...(down ? { stands: stairWay.LANDING } : {}),
      goes: wayCase.walks({ ...climb, still: 0.8, arms: null, carries, ...(leans === undefined ? {} : { leans }) }),
    });
  };
  const rails = (hand: AutoMovieHumanSide): readonly IAutoMovieStagingStatement[] => [...stairWay.rails(hand, at(STAGE_START.id, 0.2), null), seen.moved(`${hand}Palm`, "goes/land1", "goes/land4", { least: 0.6 })];
  const boxed = (down: boolean) => ({ leans: down ? -0.055 : 0.045, carries: ["box"], persons: [], things: () => [box()], also: () => bears() });
  const reads = (railed: boolean) => ({
    things: () => [inHand.loose(AutoMovieArchetypePhone.create({ location: here(), id: "phone", model: "iphone16" }))], also: () => [...phoned(), ...(railed ? rails("left") : [])],
  });
  return [
    goes("handrail", false, { also: () => rails("left") }), goes("handrail-down", true, { also: () => rails("right") }), goes("box", false, boxed(false)), goes("box-down", true, boxed(true)),
    goes("phone", false, reads(false)), goes("phone-rail", false, reads(true)),
  ];
}

function box(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeBox.create({ location: here(), id: "box", width: 0.34, height: 0.28, depth: 0.28, mass: 6, sideHandles: true }, 1));
}

/** Both hands have the box by its handles from the first second on, and keep it level before the trunk. */
function bears(): readonly IAutoMovieStagingStatement[] {
  const level = { type: "bounded", least: -5, most: 5 } as const;
  return [
    inHand.round("left", "box", "left", HANDLE, { turn: 180 }), propAct.joins("right holds", STAGE_START, barGrip.join("right", { on: onPart("box", "right"), radius: HANDLE }), null),
    ...SIDES.map((side) => propAct.shapes(`${side} closes`, STAGE_START, side, FINGERS.gripped, 0.2, null)),
    propAct.keeps("box stays", STAGE_START, propAct.comes(onPart("box"), shifted(onPart("a"), limbs.arms({ x: 0, y: 0.17, z: 0.69 })), 0.5, { turnX: level, turnY: level, turnZ: level })),
    promised("the box is level", here(), during(at("goes/still"), null), { type: "distance", from: onPart("box", "right"), to: onPart("box", "left"), along: seen.UP }, { least: -0.03, most: 0.03 }),
  ];
}

/** The phone before the chest is read, then the third tread is looked at, and then the phone again. */
function phoned(): readonly IAutoMovieStagingStatement[] {
  const [screen, tread] = [onPart("phone", "screen"), onPart("stairs", "step3")];
  return [
    inHand.pinched("phone", { at: { x: 0, y: 0.06, z: 0 }, out: AXES.back, fingers: { x: -0.5, y: 0.8660254, z: 0 }, before: { y: 0.02, z: 0.03 } }), propAct.shapes("right closes", STAGE_START, "right", PHONED, 0.2, null),
    propAct.keeps("phone stays", STAGE_START, propAct.comes(onPart("a", "rightPalm"), handAt("right", { ...limbs.reach(0.03, 0.09, 0.57), fingers: { x: -0.5, y: 0.7, z: 0.5 }, palm: { x: 0, y: 0.6, z: -0.8 } }), 0.6, propAct.within(25))),
    ...looks("reads", at(STAGE_START.id, 0.4), screen, 0.4, 1), ...looks("checks", at("reads head/end"), tread, 0.35, 0.5), ...looks("reads on", at("checks head/end"), screen, 0.4, null),
    ...watches("the phone", screen, "reads head/arrival"), ...watches("the tread", tread, "checks head/arrival"), ...watches("the phone again", screen, "reads on head/arrival"),
  ];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Metres from the middle line of a handle of the box to its surface. */
const HANDLE: number = 0.018;
const PHONED = { Index: [15, 25, 15], Middle: [20, 30, 20], Ring: [20, 30, 20], Little: [20, 30, 20] } as const;
