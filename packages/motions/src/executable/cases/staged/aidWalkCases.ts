import { AutoMovieArchetypeCane, AutoMovieArchetypeCrutch, AutoMovieArchetypeWalker } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import type { IStagedCase } from "./IStagedCase";
import { aidWay } from "./aidWay";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { footRaised } from "./footRaised";
import { goesWay } from "./goesWay";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { rollsOn } from "./rollsOn";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { walkWay } from "./walkWay";
import { wayCase } from "./wayCase";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Walks with a cane, behind a walking frame, between two crutches and behind a rollator, on which
 * the walker then sits.
 *
 * All steps, seconds and places are chosen.
 */
export function aidWalkCases(): readonly IStagedCase[] {
  return [caned(), framed(), swings("swingTo", 0.35, 0.12), swings("swingThrough", 0.75, -0.33), fourPoint(), rolled(false), rolled(true)];
}

/** Pairs of steps, the second foot beside the first, each of which waits until the aid stands. */
function paired(count: number, first: AutoMovieHumanSide): readonly walkWay.IStep[] {
  const other: AutoMovieHumanSide = otherOf(first);
  return Array.from({ length: count }, (_, index) => index + 1).flatMap((n) => [{ side: first, z: n * STEP, waits: MOVES }, { side: other, z: n * STEP }]);
}

/** The cane in the right hand, the left foot and the right foot, five times. */
function caned(): IStagedCase {
  const place = (n: number): IAutoMovieVector3 => ({ x: -0.25, y: 0, z: 0.2 + n * STEP });
  const walk = { steps: paired(5, "left"), by: "scene", seconds: 0.65, still: aidWay.HELD, arms: null, carries: ["cane"] } as const;
  return wayCase("locomotion-aid-walk", {
    goes: wayCase.walks(walk),
    things: () => [inHand.lying(AutoMovieArchetypeCane.create({ location: here(), id: "cane", sizes: "specimen", height: 0.86, diameter: 0.019, handleLength: 0.11, handleDiameter: 0.03, mass: 0.35 }, 1), { at: place(0) })],
    also: () => [
      aidWay.takes({ side: "right", thing: "cane", site: "grip", radius: 0.015 }, place(0)),
      aidWay.sets({ id: "sets", thing: "cane", walk, stops: ROUNDS.map((n) => [2 * n, place(n + 1)]), moves: 0.5, rest: 0.6 }),
      ...ROUNDS.map((n) => promised(`the cane stands at ${n + 1}`, here(), at(`sets/contact${n}`), { type: "distance", from: worldAt(place(n + 1)), to: onPart("cane", "tip") }, { most: 0.03 })),
    ],
  });
}

/** The frame goes ahead, then one foot after the other, three times. */
function framed(): IStagedCase {
  const place = (n: number): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0.3 + n * STEP });
  const walk = { steps: paired(3, "right"), by: "scene", seconds: 0.65, still: aidWay.HELD, arms: null, carries: ["frame"] } as const;
  const rounds: readonly number[] = ROUNDS.slice(0, 3);
  return wayCase("locomotion-aid-walk-frame", {
    goes: wayCase.walks(walk),
    things: () => [inHand.lying(AutoMovieArchetypeWalker.create({ location: here(), id: "frame", variant: "standard", height: 0.86, diameter: 0.027, depth: 0.4572, wheelWidth: 0.024 }, 1), { at: place(0) })],
    also: () => [
      aidWay.takes({ side: "left", thing: "frame", site: "leftGrip", radius: 0.0135 }, place(0)), ...aidWay.follows({ side: "right", thing: "frame", site: "rightGrip", radius: 0.0135 }, null),
      ...["leftFold", "rightFold"].map((joint) => jointKept("frame", joint, 0)),
      aidWay.sets({ id: "sets", thing: "frame", walk, stops: rounds.map((n) => [2 * n, place(n + 1)]), moves: 0.5, rest: 0.6, hold: LEVEL }),
      ...rounds.map((n) => promised(`the frame stands at ${n + 1}`, here(), at(`sets/contact${n}`), { type: "distance", from: worldAt(place(n + 1)), to: onPart("frame", "tip") }, { most: 0.03 })),
      // Neither foot moves before the frame stands.
      ...SIDES.map((side) => seen.moved(`${side}Sole`, "goes/land2", "sets/contact1", { most: limbs.leg(0.032) })),
    ],
  });
}

/** One crutch, the foot of the other side, the other crutch and the other foot, twice. */
function fourPoint(): IStagedCase {
  const walk = { steps: [1, 2, 3, 4].map((n) => ({ side: n % 2 === 1 ? "left" as const : "right" as const, z: Math.ceil(n / 2) * STEP, waits: MOVES })), by: "scene", seconds: 0.65, still: aidWay.HELD, arms: null, carries: ["leftCrutch", "rightCrutch"] } as const;
  const sets = (side: AutoMovieHumanSide, before: number) => aidWay.sets({
    id: `${side} sets`, thing: `${side}Crutch`, walk, stops: [0, 1].map((n) => [before + 2 * n, crutchAt(side, 0.12 + (n + 1) * STEP)]), moves: 0.5, rest: 0.6,
  });
  return wayCase("locomotion-crutches-fourPoint", {
    goes: wayCase.walks(walk), things: () => SIDES.map(crutch),
    also: () => [...SIDES.map(taken), sets("right", 0), sets("left", 1), ...SIDES.map((side) => seen.moved(`${side}Sole`, "goes/begin", "right sets/contact0", { most: limbs.leg(0.032) }))],
  });
}

/**
 * Both crutches go ahead, and the body swings to them or past them on its arms, twice. The left
 * foot never bears.
 *
 * @param step Metres of one swing.
 * @param before Metres by which the tips stand ahead of the place where the foot then lands.
 */
function swings(mode: "swingTo" | "swingThrough", step: number, before: number): IStagedCase {
  const rounds = [1, 2] as const;
  const tipsAt = (n: number): number => (n === 0 ? 0.12 : n * step + before);
  const spared = (z: number): IAutoMovieMotionPlacing => footRaised("left", { y: 0.14, z: z - 0.12 });
  const tips = (z: number): readonly IAutoMovieMotionPlacing[] => SIDES.map((side) => ({ frame: onPart(`${side}Crutch`, "tip"), in: { type: "world" }, place: { ...crutchAt(side, z), y: 0.05 }, spread: { distance: 0.03, angle: 40 } }));
  const beats = rounds.flatMap((n) => {
    const [stood, lands] = [(n - 1) * step, n * step];
    return [
      beat(`tipsUp${n}`, 0.25, { root: setCase.hipsAt({ x: -0.06, y: -0.02, z: stood }), named: [spared(stood)] }),
      beat(`tipsPass${n}`, 0.25, { named: tips((tipsAt(n - 1) + tipsAt(n)) / 2) }), beat(`tipsDown${n}`, 0.25, { root: setCase.hipsAt({ x: -0.06, y: -0.03, z: stood + 0.05 }), named: [spared(stood + 0.05)] }),
      // The arms bear the body over the tips.
      beat(`footUp${n}`, 0.3, { root: setCase.hipsAt({ x: -0.03, y: -0.02, z: (stood + tipsAt(n)) / 2 }) }),
      beat(`footPass${n}`, 0.35, { root: setCase.hipsAt({ y: 0.02, z: (stood + lands) / 2 }), named: [spared((stood + lands) / 2), footRaised("right", { y: 0.05, z: (stood + lands) / 2 })] }),
      beat(`footDown${n}`, 0.35, { root: setCase.hipsAt({ x: -0.04, y: -0.03, z: lands - 0.06 }), named: [spared(lands)] }), beat(`stood${n}`, 0.35, { root: setCase.hipsAt({ x: -0.06, y: -0.02, z: lands }), named: [spared(lands)] }),
    ];
  });
  const planted = (side: AutoMovieHumanSide): readonly IContact[] => rounds.map((n) => ({
    a: worldAt(crutchAt(side, tipsAt(n))), b: onPart(`${side}Crutch`, "tip"), hold: { ...tilted(35), x: ZERO, y: ZERO, z: ZERO }, from: `tipsDown${n}`, to: n === 1 ? "tipsUp2" : null, sets: `tipsUp${n}`,
  }));
  return companyCase(`locomotion-crutches-${mode}`, {
    seconds: aidWay.HELD + 2 * 2.1 + 0.6, persons: [{ id: "a", moves: true }], things: () => SIDES.map(crutch),
    does: () => [
      ...SIDES.map(taken),
      AutoMovieMotionPassage.course({
        id: "goes", location: here(), from: STAGE_START, beats: [beat("held", aidWay.HELD), ...beats], balanced: [{ bodies: ["a", ...CRUTCHES], from: "begin", to: "held" }, { bodies: ["a", ...CRUTCHES], from: "stood2", to: null }],
        contacts: [
          stanceWay.placed("left", {}, { from: "begin", to: "held", sets: null }), stanceWay.placed("right", {}, { from: "begin", to: "footUp1", sets: null }),
          stanceWay.placed("right", { z: step }, { from: "footDown1", to: "footUp2", sets: null }), stanceWay.placed("right", { z: 2 * step }, { from: "footDown2", to: null, sets: null }), ...SIDES.flatMap(planted),
        ],
      }),
      promised("the body goes along", here(), at("goes/stood2"), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: seen.AHEAD }, { least: 2 * step - 0.08, most: 2 * step + 0.08 }),
      seen.past("leftSole", onPart("ground", "top"), seen.UP, ["goes/tipsDown1", "goes/stood2"], { least: limbs.leg(0.054) }),
    ],
  });
}

function crutch(side: AutoMovieHumanSide): IPlacedModel {
  return inHand.lying(AutoMovieArchetypeCrutch.create({ location: here(), id: `${side}Crutch`, height: 0.8, shaft: 0.011, baseRadius: 0.023, baseHeight: 0.037, cuffSection: 0.007, topSetback: 0.06, handleDiameter: 0.038 }, 1), { at: crutchAt(side, 0.12) });
}

function taken(side: AutoMovieHumanSide): IAutoMovieStagingStatement {
  return aidWay.takes({ side, thing: `${side}Crutch`, site: "grip", radius: 0.019 }, crutchAt(side, 0.12));
}

function crutchAt(side: AutoMovieHumanSide, z: number): IAutoMovieVector3 {
  return { x: side === "left" ? 0.28 : -0.28, y: 0, z };
}

/** Two metres behind the rollator, which stands still again. Then the walker may turn round and sit down on it. */
function rolled(sits: boolean): IStagedCase {
  const ahead = walkWay.along({ points: [{ z: WAY }], step: 0.42, ...(sits ? {} : { first: "left" }) });
  const walk = { steps: sits ? walkWay.then(ahead, walkWay.turns(180).map((step, index) => (index === 0 ? { ...step, waits: 0.6 } : step))) : ahead, by: "scene", seconds: 0.65, still: aidWay.HELD, arms: null } as const;
  const [begins, ends] = [aidWay.HELD, walkWay.lasts({ ...walk, steps: ahead })];
  const walked = walkWay.parts(walk);
  const mark = (seconds: number, z: number, speed?: number): goesWay.IMark => ({ at: seconds, place: { x: 0, y: 0, z: BEFORE + z }, ...(speed === undefined ? {} : { speed }) });
  const seconds: number = walkWay.lasts(walk) + (sits ? 2.4 : 0.6);
  const [first, ...others] = walked.beats;
  const hips = ({ x, y, z }: IAutoMovieVector3): IAutoMovieMotionPlacing => ({ ...walked.hips(0), place: { x, y, z } });
  return companyCase(sits ? "locomotion-rollator-seat" : "locomotion-rollator", {
    seconds, persons: [{ id: "a", moves: true }],
    things: () => [inHand.lying(AutoMovieArchetypeWalker.create({ location: here(), id: "rollator", variant: "rollator", ...AutoMovieArchetypeWalker.ROLLATOR_REFERENCE }, 1), { at: { x: 0, y: 0, z: BEFORE } })],
    does: () => [
      goesWay("rollator", { type: "world" }, [mark(0, 0, 0), mark(begins + 0.3, 0, 0), mark((begins + 0.3 + ends) / 2, WAY / 2), mark(ends, WAY, 0), mark(seconds, WAY, 0)]),
      ...rollsOn("rollator", ["frontLeftWheelSpin", "rearLeftWheelSpin", "frontRightWheelSpin", "rearRightWheelSpin"]), ...["frontLeftSwivel", "frontRightSwivel", "seatFold"].map((joint) => jointKept("rollator", joint, 0)),
      ...SIDES.flatMap((side) => aidWay.follows({ side, thing: "rollator", site: `${side}Grip`, radius: AutoMovieArchetypeWalker.ROLLATOR_REFERENCE.diameter / 2 }, sits ? `goes/land${ahead.length}` : null)),
      AutoMovieMotionPassage.course({
        id: "goes", location: here(), from: STAGE_START,
        beats: [first!, ...others, ...(sits ? [
          beat("bends", 0.6, { root: hips({ x: 0, y: -0.1, z: WAY + 0.2 }), named: [{ frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), place: { x: 0, z: WAY - 0.1 }, spread: { distance: 0.05, angle: 20 } }] }),
          beat("sits", 0.6, { root: hips({ x: 0, y: -0.27, z: WAY + BEFORE - 0.05 }) }), beat("rests", 0.5, { root: hips({ x: 0, y: -0.27, z: WAY + BEFORE - 0.05 }) }),
        ] : [])],
        contacts: [...walked.contacts(null), ...(sits ? [{ a: onPart("rollator", "seat"), b: onPart("a", "seat"), hold: SEATED, from: "sits", to: null, sets: null }] : [])],
        balanced: sits ? walked.balanced.slice(0, 1) : walked.balanced,
      }),
      seen.moved(onPart("rollator", "tip"), "goes/still", `goes/land${ahead.length}`, { least: WAY - 0.1, most: WAY + 0.1 }, seen.AHEAD),
      ...(sits ? [promised("the walker sits on it", here(), at("goes/rests"), { type: "distance", from: onPart("rollator", "seat"), to: onPart("a", "seat") }, { most: 0.12 })] : []),
    ],
  });
}

const CRUTCHES: readonly string[] = ["leftCrutch", "rightCrutch"];
const ROUNDS: readonly number[] = [0, 1, 2, 3, 4];

/** Metres of one step with an aid, and seconds for which the feet wait for it. */
const STEP: number = 0.3;
const MOVES: number = 0.6;

/** Metres that the rollator goes, and by which it stands ahead of the walker. */
const WAY: number = 2;
const BEFORE: number = 0.5;

const LEVEL: IAutoMovieDirections = { turnX: bounded(3), turnY: { type: "open" }, turnZ: bounded(3) };

/** The seat is met by the body where it then is, and does not let it slide. */
const SEATED: IAutoMovieDirections = { ...tilted(50), x: bounded(0.06), y: ZERO, z: bounded(0.1) };
