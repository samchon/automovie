import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigLink, IAutoMovieStaging, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stagingFinding } from "../finding-placing/stagingFinding";
import { frameMotion } from "../frame-moving/frameMotion";
import type { ILeg } from "../leg-solving/ILeg";
import type { IPassState } from "../leg-solving/IPassState";
import type { IPasses } from "../leg-solving/IPasses";
import { playSteps } from "../leg-solving/playSteps";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { eventsOfImpacts } from "../strike-resolving/eventsOfImpacts";
import { bindPasses } from "../test/bindPasses";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { supportRig } from "../test/support/supportRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import type { IFoundTouch } from "./IFoundTouch";
import { findTouches } from "./findTouches";
import { layTouches } from "./layTouches";

/** Seconds of a drive to its far end and back. */
const TURNS: number = 1.5;
const END: number = 2 * TURNS;

/**
 * Two drives on a fixed stand, each with one driven link. The keys lead it from 0 to `far` and back, at
 * rest at each key, and a block 0.1 m thick with its top at height 0 stands in the way from `stops` on.
 */
const DRIVES: readonly IDrive[] = [
  // The face of the head stands 0.3 m above the block and would go 0.1 m past the far side of it.
  { name: "a head on a rail", motion: "slide", tip: { x: 0, y: -0.05, z: 0 }, half: { x: 0.05, y: 0.05, z: 0.05 }, height: 0.4, at: 0, far: -0.5, stops: -0.3 },
  // The low far corner of a bar of 1 m is met where sin(a) - 0.05 cos(a) = -0.3.
  {
    name: "a bar on a hinge", motion: "turn", tip: { x: 0.5, y: 0, z: 0 }, half: { x: 0.5, y: 0.05, z: 0.05 }, height: 0.3, at: 1, far: -40,
    stops: AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(0.05, 1) - AutoMovieGeometryMath.asin(0.3 / Math.sqrt(1.0025))),
  },
];

/** Read one drive before and after its touch. Each look still runs a new search. */
const freeDrives = new Map<IDrive, IPlay>();
function freeDrive(drive: IDrive): IPlay {
  let free = freeDrives.get(drive);
  if (free === undefined) {
    free = play(stageOf(drive), []);
    freeDrives.set(drive, free);
  }
  return free;
}

describe.each(DRIVES)("$name that is driven through a solid block", (drive): void => {
  let kept: IPlay | undefined;
  const stopped = () => kept ??= play(stageOf(drive), freeDrive(drive).touches);

  test("is found to be behind the plane of the touch until its way is back", (): void => {
    const [touch, another] = freeDrive(drive).touches;
    assert.ok(touch !== undefined && another === undefined);
    const { time } = TRIAL_SETTING.tolerance;
    near(touch.second, stopsAt(drive), time, "it meets the block");
    assert.ok(touch.until !== null);
    near(touch.until, END - stopsAt(drive), time, "it is back");
    // Where neither side turns either one can carry the plane. Where one turns it lies on the other.
    if (drive.motion === "turn") assert.equal(touch.outside, "b");
  });

  test("stops at the block and goes on as driven where its way is back", (): void => {
    const { valueAt, detail } = stopped();
    // The corner of the bar lies 1 m from its hinge.
    const within: number = TRIAL_SETTING.tolerance.distance * (drive.motion === "turn" ? 180 / Math.PI : 1);
    for (let step: number = 0; step <= 30; ++step) {
      const second: number = (END * step) / 30;
      near(valueAt(second), Math.max(drive.stops, keyed(drive, second)), within, `the drive at ${second} s of ${detail}`);
    }
  });

  test("keeps the corner clear between the last solved pose and release", () => {
    const { until } = freeDrive(drive).touches[0]!;
    assert.ok(until !== null);
    const { times, valueAt, poses, detail } = stopped();
    const start = times[times.indexOf(until) - 1];
    assert.ok(start !== undefined, detail);
    // The departing tangent contributes s²(s - 1), greatest in magnitude at two thirds.
    const second = start + (until - start) * 2 / 3;
    const within = TRIAL_SETTING.tolerance.distance * (drive.motion === "turn" ? 180 / Math.PI : 1);
    near(valueAt(second), Math.max(drive.stops, keyed(drive, second)), within, detail);
    // On the straight rail a single new pose beside the release suffices after the first solve.
    if (drive.motion === "slide") assert.ok(poses <= 2, detail);
  });

  test("asks for no pose without the touch and for no more than two halvings with it", (): void => {
    assert.equal(freeDrive(drive).poses, 0);
    // A cubic through the middle of a stretch leaves a sixteenth of the miss, so two halvings
    // bring 0.5 m below 0.005 m. They ask for 1, 2 and 4 poses.
    const { poses, detail } = stopped();
    assert.ok(poses > 0 && poses <= 7, `${poses} poses of ${detail}`);
  });
});

describe("A head on two rails that dips into the block for a moment", (): void => {
  // One rail goes down at 1.68 m/s and the other one eases up by 7.27 m within 3 s. Neither turns, but
  // together they are behind the top of the block for 0.21 s and lowest at 0.4 s. That is less than a
  // quarter of any stretch between two seconds at which a curve changes or turns.
  const [DOWN, UP]: readonly [number, number] = [-1.68, 7.27];
  const drive: IDrive = { ...DRIVES[0]!, far: -8 };
  const stage: IAutoMovieStaging = stageOf(drive, ["sinks", "rises"]);
  const staging: IAutoMovieStaging = {
    ...stage,
    statements: stage.statements.map((statement) => statement.type !== "base" ? statement : {
      ...statement, keys: ([["begin", 0, 0], ["back", DOWN * END, UP]] as const).map(([moment, low, high]) => ({
        at: atMoment(moment), values: [{ of: "sinks", axis: "way", value: low, rate: DOWN }, { of: "rises", axis: "way", value: high, rate: 0 }],
      })),
    }),
  };
  const wayAt = (second: number): number => {
    const share: number = second / END;
    return DOWN * second + UP * share * share * (3 - 2 * share);
  };
  /** The second at which the way crosses the top of the block between one before it and one behind it. */
  const crosses = (before: number, behind: number): number => {
    let [open, closed]: [number, number] = [before, behind];
    for (let round: number = 0; round < 40; ++round) {
      const middle: number = (open + closed) / 2;
      if (wayAt(middle) > drive.stops) open = middle;
      else closed = middle;
    }
    return open;
  };
  const [meets, parts]: readonly [number, number] = [crosses(0, 0.4), crosses(TURNS, 0.4)];
  let first: IPlay | undefined;
  const before = () => first ??= play(staging, []);

  test("is found behind the plane although it is back before the next look", (): void => {
    assert.ok(parts - meets < (TURNS - meets) / 4, "a look at each quarter misses it");
    const free = before();
    const [touch, another] = free.touches;
    assert.ok(touch !== undefined && another === undefined, free.detail);
    const { time } = TRIAL_SETTING.tolerance;
    near(touch.second, meets, time, "it meets the block");
    assert.ok(touch.outside !== undefined && touch.until !== null, free.detail);
    near(touch.until, parts, time, "it is back");
  });

  test("stays on the block meanwhile", (): void => {
    const { placeOf, detail } = play(staging, before().touches);
    for (let step: number = 0; step <= 60; ++step) {
      const second: number = (END * step) / 60;
      const { y }: IAutoMovieVector3 = placeOf("head", { x: 0, y: 0, z: 0 }, second);
      near(y - drive.height, Math.max(drive.stops, wayAt(second)), TRIAL_SETTING.tolerance.distance, `the head at ${second} s of ${detail}`);
    }
  });
});

test("a head that a goal brings to the block stays on it where its keys lead on into it", (): void => {
  const drive: IDrive = DRIVES[0]!;
  const stage: IAutoMovieStaging = stageOf(drive);
  // The keys alone are at -0.13 m by then. The low face of the head has to be on the top of the block.
  const HITS: number = 0.5;
  const face = { ...TRIAL_ORIGIN, position: { x: 0, y: drive.tip.y - drive.half.y, z: 0 } };
  const staging: IAutoMovieStaging = {
    ...stage,
    bodies: stage.bodies.map((body) => body.id !== "drive" || body.rig?.type !== "rig" ? body : {
      ...body, rig: { ...body.rig, sites: [{ id: "face", material: "surface", surface: { type: "point" }, on: { type: "link", id: "head", frame: face } }] },
    }),
    statements: [...stage.statements, momentAt("hits", HITS), goalOnPlace("strikes", atMoment("hits"), onBody("drive", "face"), { x: 0, y: 0, z: 0 })],
  };
  const { valueAt, detail } = play(staging, play(staging, []).touches);
  const { distance } = TRIAL_SETTING.tolerance;
  near(valueAt(HITS), drive.stops, distance, `the goal of ${detail}`);
  for (let step: number = 0; step <= 60; ++step)
    assert.ok(valueAt((END * step) / 60) >= drive.stops - distance, `${valueAt((END * step) / 60)} m at ${(END * step) / 60} s of ${detail}`);
  near(valueAt(END), 0, distance, "it goes back with its keys");
});

test("a head that turns another corner into the block stays outside with both", (): void => {
  // A head 0.2 m wide goes down on its rail until its middle is level with the top of the block and back,
  // while it turns from 40 to -40 degrees. One of its low corners comes in first. Held at the top alone,
  // it lets the other one in by 0.2 sin(a), which is 0.028 m where the way of the first is back.
  const HALF: IAutoMovieVector3 = { x: 0.1, y: 0.05, z: 0.05 };
  const drive: IDrive = { ...DRIVES[0]!, tip: { x: 0, y: 0, z: 0 }, half: HALF, far: -0.4 };
  const stage: IAutoMovieStaging = stageOf(drive, ["sinks", "turns"]);
  const staging: IAutoMovieStaging = {
    ...stage,
    bodies: stage.bodies.map((body) => body.id !== "drive" || body.rig?.type !== "rig" ? body : {
      ...body, rig: { ...body.rig, joints: body.rig.joints!.map((joint) => joint.id !== "turns" ? joint : {
        ...joint, motion: { type: "axes" as const, axes: [{ id: "way", motion: "turn" as const, rest: 0, direction: { x: 0, y: 0, z: 1 }, range: { least: -45, most: 45 } }] },
      }) },
    }),
    statements: stage.statements.map((statement) => statement.type !== "base" ? statement : {
      ...statement, keys: ([["begin", 0, 40], ["far", drive.far, 0], ["back", 0, -40]] as const).map(([moment, low, turn]) => ({
        at: atMoment(moment), values: [{ of: "sinks", axis: "way", value: low, rate: 0 }, { of: "turns", axis: "way", value: turn, rate: -80 / END }],
      })),
    }),
  };
  const lowest = ({ placeOf }: IPlay, second: number): number =>
    Math.min(...[-HALF.x, HALF.x].map((x) => placeOf("head", { x, y: -HALF.y, z: 0 }, second).y));
  const seconds: readonly number[] = Array.from({ length: 61 }, (_, step) => (END * step) / 60);
  let touches: readonly IFoundTouch[] = [];
  let played: IPlay = play(staging, touches);
  const { distance } = TRIAL_SETTING.tolerance;
  assert.ok(Math.min(...seconds.map((second) => lowest(played, second))) < -2 * distance, "without a touch it goes into the block");
  const rounds: number[] = [];
  while (played.touches.length > 0 && rounds.length < 4) {
    touches = played.touches;
    rounds.push(touches.length);
    played = play(staging, touches);
  }
  assert.deepEqual(rounds, [1, 2], played.detail);
  for (const second of seconds)
    assert.ok(lowest(played, second) >= -distance, `${lowest(played, second)} m at ${second} s of ${played.detail}`);
});

test("a third body that moves far away costs the search for a touch nothing", (): void => {
  const drive: IDrive = DRIVES[0]!;
  const alone: IAutoMovieStaging = stageOf(drive);
  const [{ rig }] = alone.bodies as readonly [IAutoMovieStaging["bodies"][number], ...IAutoMovieStaging["bodies"]];
  assert.ok(rig?.type === "rig");
  // It goes up and down twelve times while the drive goes down and up once.
  const steps: readonly number[] = Array.from({ length: 11 }, (_, step) => step + 1);
  const watched: IAutoMovieStaging = {
    ...alone,
    bodies: [...alone.bodies, placeBody("other", rig, { place: { ...TRIAL_ORIGIN, position: { x: 50, y: 5, z: 0 } } }, true)],
    statements: [
      ...alone.statements,
      ...steps.map((step) => momentAt(`step${step}`, (END * step) / 12)),
      {
        type: "base", id: "shakes", body: "other", during: spanOf(atMoment("begin"), atMoment("back")), pace: { type: "keyed" },
        keys: ["begin", ...steps.map((step) => `step${step}`), "back"].map((moment, step) => ({
          at: atMoment(moment), values: [{ of: "joint", axis: "way", value: step % 2 === 0 ? 0 : 0.1, rate: 0 }],
        })),
      },
    ],
  };
  const [one, three] = [freeDrive(drive), play(watched, [])].map(({ look, touches }) => {
    let read: number = 0;
    look((passes) => ({ ...passes, sweepTree: (props) => { ++read; return passes.sweepTree(props); } }));
    return { read, touches };
  });
  assert.equal(one!.touches.length, 1);
  assert.deepEqual(three!.touches, one!.touches);
  assert.equal(three!.read, one!.read);
});

test("the second at which a way is back is found in a few looks instead of one for each halving", (): void => {
  for (const drive of DRIVES) {
    const { look, touches: [found] } = freeDrive(drive);
    let looks: number = 0;
    const { next } = look((passes) => ({
      ...passes,
      placeFrames: (props) => {
        ++looks;
        return passes.placeFrames(props);
      },
    }));
    assert.equal(next?.touches[0]?.until, found!.until);
    // One of four looks at the way back crosses the plane, and 16 readings lead there. Halving that quarter down to the
    // time tolerance takes 9 more.
    assert.equal(Math.ceil(Math.log2(TURNS / 4 / TRIAL_SETTING.tolerance.time)), 9);
    assert.ok(looks <= 16 + 4, `${looks} looks of ${drive.name}`);
  }
});

test("whatever keeps a touch from being read is told at its second", (): void => {
  const { look, touches: [found] } = freeDrive(DRIVES[1]!);
  const finding: IPasses.IFinding = stagingFinding({ kind: "uncalculated", segments: [], value: null, expected: "A place", reason: "The frame has none.", fix: "None." });
  // The bar overlaps on its way down and on its way back, so two readings write a touch on both links.
  // The third one asks which of them turns less, and each further one whether the way is back.
  for (const [reads, touches] of [[0, undefined], [2, [undefined]], [3, ["b"]]] as const) {
    let done: number = 0;
    const told: (readonly [IPasses.IFinding, number | undefined])[] = [];
    const { next } = look((passes) => ({
      ...passes,
      placeFrames: (props) => done++ < reads ? passes.placeFrames(props) : { success: false, value: null, errors: [finding] },
      tell: (one, second) => void told.push([one, second]),
    }));
    assert.deepEqual(next?.touches.map(({ outside }) => outside), touches, `after ${reads} readings`);
    assert.ok(told.every(([one]) => one === finding));
    const seconds: readonly (number | undefined)[] = told.map(([, second]) => second);
    assert.equal(seconds.length, reads === 0 ? 2 : 1, `findings after ${reads} readings`);
    if (reads < 3) assert.equal(seconds[0], found!.second);
    else assert.ok(seconds[0]! > found!.second && seconds[0]! < found!.until!, `${seconds[0]} s`);
  }
});

test("a back that leans into a wall stops at it over feet that stay on the ground", (): void => {
  // The hinge lies 0.25 m above the hips. The front edge of the back stands 0.5 m above it and 0.1 m ahead.
  const FACE: number = 0.25;
  const rig: IAutoMovieRig = supportRig();
  const back: IAutoMovieRig = {
    ...rig,
    links: rig.links.map((link) => link.id === "spine"
      ? { ...link, solids: [{ kind: "box", id: "back", material: "rubber", halfExtents: { x: 0.1, y: 0.25, z: 0.1 }, transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.25, z: 0 } } }] }
      : link),
  };
  const wall: IAutoMovieRig = createBlockRig({ id: "wall", half: { x: 0.4, y: 0.3, z: 0.05 }, mass: null, sites: [] });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "leans", end: { ...atMoment("begin"), offset: END },
    bodies: [
      placeBody("leaner", back, {
        place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.95, z: 0 } },
        // Two bars of 0.375 and 0.5 m span 0.825 m from the hip to the ankle.
        values: ["left", "right"].flatMap((side) => [
          { of: `${side}Thigh`, axis: "x", value: -22.6 }, { of: `${side}Shank`, axis: "x", value: 39.35 }, { of: `${side}Foot`, axis: "x", value: -16.75 },
        ]),
      }),
      placeGround(),
      placeBody("wall", wall, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1.5, z: FACE + 0.05 } } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("far", TURNS), momentAt("back", END),
      ...([["leftSole", 0.125], ["rightSole", -0.125]] as const).map(([site, x]) =>
        meetAt(site, spanOf(atMoment("begin")), offsetFrom(onBody("ground", "floor"), { x, y: 0, z: 0 }), onBody("leaner", site))),
      {
        type: "base", id: "drives", body: "leaner", during: spanOf(atMoment("begin"), atMoment("back")), pace: { type: "keyed" },
        keys: ([["begin", 0], ["far", 60], ["back", 0]] as const).map(([moment, value]) => ({
          at: atMoment(moment), values: [{ of: "spine", axis: "x", value, rate: 0 }],
        })),
      },
      {
        type: "meeting", id: "stops", during: spanOf(atMoment("begin")), a: { bodies: ["leaner"] }, b: { bodies: ["wall"] },
        law: { type: "solid", rebound: 0, friction: 0 },
      },
    ],
  };
  const aheadAt = ({ placeOf }: IPlay, second: number): number => placeOf("spine", { x: 0, y: 0.5, z: 0.1 }, second).z;
  const free: IPlay = play(staging, []);
  const seconds: readonly number[] = Array.from({ length: 31 }, (_, step) => (END * step) / 30);
  const most: number = Math.max(...seconds.map((second) => aheadAt(free, second)));
  assert.ok(most > FACE + 0.1, `without the touch it leans through the wall: ${seconds.map((second) => aheadAt(free, second).toFixed(3)).join(" ")} m of ${free.detail}`);
  const kept: IPlay = play(staging, free.touches);
  const { distance } = TRIAL_SETTING.tolerance;
  for (const second of seconds) {
    assert.ok(aheadAt(kept, second) <= FACE + distance, `${aheadAt(kept, second)} m at ${second} s of ${kept.detail}`);
    for (const [foot, x] of [["leftFoot", 0.125], ["rightFoot", -0.125]] as const) {
      const off: number = AutoMovieGeometryVector3.distance(kept.placeOf(foot, { x: 0, y: -0.125, z: 0 }, second), { x, y: 0, z: 0 });
      assert.ok(off <= distance, `the sole of ${foot} is ${off} m off at ${second} s of ${kept.detail}`);
    }
  }
  assert.deepEqual(kept.impacts, free.touches.map(({ second }) => second), "each touch is told as an impact");
});

/** The value to which the keys lead. Both ways ease in and out as one cubic. */
function keyed({ far }: IDrive, second: number): number {
  const share: number = Math.min(second, END - second) / TURNS;
  return far * share * share * (3 - 2 * share);
}

/** The second at which the keys first lead to the block, by halving the first way. */
function stopsAt(drive: IDrive): number {
  let [low, high]: [number, number] = [0, TURNS];
  for (let round: number = 0; round < 40; ++round) {
    const middle: number = (low + high) / 2;
    if (keyed(drive, middle) > drive.stops) low = middle;
    else high = middle;
  }
  return high;
}

/** Each joint after the first one carries on from a link without a shape. The keys lead the first one. */
function stageOf({ motion, tip, half, height, at, far }: IDrive, joints: readonly string[] = ["joint"]): IAutoMovieStaging {
  const links: readonly string[] = ["stand", ...joints.slice(1), "head"];
  const block: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.4, y: 0.05, z: 0.4 }, mass: null, sites: [] });
  const head: IAutoMovieRigLink = {
    id: "head",
    mass: { mass: 2, centre: tip, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
    solids: [{ kind: "box", id: "headSolid", material: "surface", halfExtents: half, transform: { ...TRIAL_ORIGIN, position: tip } }],
  };
  const rig: IAutoMovieRig = {
    type: "rig", id: "drive", sites: [],
    materials: block.materials!,
    links: links.map((id) => id === "head" ? head : { ...head, id, solids: [] }),
    joints: joints.map((id, index) => ({
      id, parent: links[index]!, child: links[index + 1]!, frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{
          id: "way", motion, rest: 0,
          direction: motion === "turn" ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 },
          range: { least: 2 * far, most: -far },
        }],
      },
    })),
  };
  return {
    ...TRIAL_SETTING, id: "driven", gravity: { x: 0, y: 0, z: 0 }, end: { ...atMoment("begin"), offset: END },
    bodies: [
      placeBody("drive", rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: 0 } } }, true),
      placeBody("block", block, { place: { ...TRIAL_ORIGIN, position: { x: at, y: -0.05, z: 0 } } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("far", TURNS), momentAt("back", END),
      {
        type: "base", id: "drives", body: "drive", during: spanOf(atMoment("begin"), atMoment("back")), pace: { type: "keyed" },
        keys: ([["begin", 0], ["far", far], ["back", 0]] as const).map(([moment, value]) => ({
          at: atMoment(moment), values: [{ of: "joint", axis: "way", value, rate: 0 }],
        })),
      },
      {
        type: "meeting", id: "stops", during: spanOf(atMoment("begin")), a: { bodies: ["drive"] }, b: { bodies: ["block"] },
        law: { type: "solid", rebound: 0, friction: 0 },
      },
    ],
  };
}

/** Play a staging once with the touches that are known and look for further ones. */
function play(staging: IAutoMovieStaging, touches: readonly IFoundTouch[]): IPlay {
  const bound: IPasses = bindPasses();
  let poses: number = 0;
  const passes: IPasses = {
    ...bound,
    solvePose: (...args) => {
      ++poses;
      return bound.solvePose(...args);
    },
  };
  const leg: ILeg = { second: -Infinity, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [] };
  const state: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map(), touches };
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const { touches: laid, ...rest } = valueOf(layTouches({ passes, ...declared, leg, touches }));
  const timed = { ...valueOf(setTimes({ passes, ...rest, ways: [], state })), touches: laid };
  const played = playSteps(timed, state, null);
  assert.ok(played.type === "played");
  const { movement: { pieces }, distances: { measured } } = played;
  const look: IPlay["look"] = (change) => findTouches({ ...timed, passes: change(passes) }, {
    pieces, measured, touches, counts: state.counts, begin: leg.second,
    ends: () => Float64Array.from(staging.bodies, () => END), write: () => null,
  });
  const { next, open } = look((one) => one);
  const way = pieces.find(({ body }) => body === 0)!.coordinates[0]!;
  return {
    poses, look, touches: next?.touches ?? [],
    impacts: eventsOfImpacts(timed, pieces, END).map(({ second }) => second),
    placeOf: (link, position, second) => valueOf(frameMotion(timed, pieces, [{
      type: "fixed", body: 0, link: timed.staging.bodies[0]!.rig.links.findIndex(({ id }) => id === link), site: -1,
      transform: { ...TRIAL_ORIGIN, position },
    }], second, second === END ? "left" : "right"))[0]!.at.position,
    times: way!.times,
    valueAt: (second) => evaluateStagedCurve(way, second)[0]!,
    detail: JSON.stringify({ touches, open, next: next?.touches, times: Array.from(way!.times), values: Array.from(way!.coefficients) }),
  };
}

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}

interface IPlay {
  /** Poses that were solved. */
  readonly poses: number;

  /** Looks for further touches in the movement with changed passes. */
  readonly look: (change: (passes: IPasses) => IPasses) => ReturnType<typeof findTouches>;

  /** What a further round would be played with, or nothing. */
  readonly touches: readonly IFoundTouch[];

  /** The seconds at which an impact is told. */
  readonly impacts: readonly number[];

  /** Where a point of a link of the first body is in the world. */
  readonly placeOf: (link: string, position: IAutoMovieVector3, second: number) => IAutoMovieVector3;

  /** Knots of the first driven coordinate. */
  readonly times: Float64Array;

  /** The value of the first joint of the first body. */
  readonly valueAt: (second: number) => number;

  /** What was found, for the message of a failure. */
  readonly detail: string;
}

interface IDrive {
  readonly name: string;
  readonly motion: "slide" | "turn";

  /** Centre of the driven link from its joint, metres. */
  readonly tip: IAutoMovieVector3;
  readonly half: IAutoMovieVector3;

  /** Height of the joint above the block, metres. */
  readonly height: number;

  /** Place of the block along X, metres. */
  readonly at: number;

  /** Value of the far key and that at which the block is met, metres or degrees. */
  readonly far: number;
  readonly stops: number;
}
