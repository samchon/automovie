import type {
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { layWays } from "../way-playing/layWays";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { playSteps } from "./playSteps";

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** One joint that moves a bar beside a block that stands still. */
interface IMember {
  readonly name: string;

  /** The far end of the bar from its joint. */
  readonly to: IAutoMovieVector3;
  readonly motion: IAutoMovieRigAxis["motion"];
  readonly direction: IAutoMovieVector3;

  /** Where the joint stands at first, clear of the block. */
  readonly start: number;

  /** Where the joint rests, in the block and beside it. */
  readonly rests: readonly [inside: number, beside: number];
  readonly block: IAutoMovieVector3;
}

const MEMBERS: readonly IMember[] = [
  // A finger 10 degrees below level over a block that it would cross at 40.
  { name: "finger", to: { x: 0, y: 0, z: 0.4 }, motion: "turn", direction: { x: 1, y: 0, z: 0 }, start: 10, rests: [40, -10], block: { x: 0, y: -0.25, z: 0.3 } },
  // A leg that is raised before it, over a ground 5 cm higher than its length.
  { name: "leg", to: { x: 0, y: -0.8, z: 0 }, motion: "turn", direction: { x: 1, y: 0, z: 0 }, start: -60, rests: [0, -80], block: { x: 0, y: -0.79, z: 0 } },
  // A slide that is drawn back from a block on its way.
  { name: "slide", to: { x: 0, y: 0, z: 0.3 }, motion: "slide", direction: { x: 0, y: 0, z: 1 }, start: 0, rests: [0.4, -0.2], block: { x: 0, y: 0, z: 0.7 } },
];

/** The member is kept off the block from a moment on that comes as early as it may, and then goes on to a value. */
const stage = ({ name, to, motion, direction, start, block }: IMember, rest: number): IAutoMovieStaging => {
  const isSlide: boolean = motion === "slide";
  const rig: IAutoMovieRig = {
    type: "rig", id: name,
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [{ id: "mount", mass: null, solids: [] }, createBarLink({ id: "bar", from: TRIAL_ORIGIN.position, to, radius: 0.02, material: "surface", mass: 1, centre: 0.5, gyration: 0.3 })],
    joints: [{
      id: "joint", parent: "mount", child: "bar", frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{ id: "way", motion, direction, range: isSlide ? { least: -1, most: 1 } : { least: -170, most: 170 }, rest, speed: isSlide ? 2 : 720, acceleration: isSlide ? 20 : 7200 }],
      },
    }],
  };
  return {
    ...TRIAL_SETTING, id: "waits", end: atMoment("end"),
    bodies: [
      placeBody(name, rig, { values: [{ of: "joint", value: start }] }, true),
      placeBody("block", createBlockRig({ id: "block", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: null, sites: [] }), { place: { position: block, rotation: TRIAL_ORIGIN.rotation } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 4),
      { type: "instant", id: "ready", bounds: [{ after: atMoment("begin"), least: 0 }] },
      { type: "instant", id: "open", bounds: [{ after: atMoment("ready"), least: 0.6, most: 0.6 }] },
      {
        type: "goal", id: "clears", when: { type: "moment", at: atMoment("ready") }, by: [{ body: name, of: "joint" }],
        aim: { type: "measure", measure: { type: "clearance", a: { bodies: [name], only: [{ body: name, part: "bar" }] }, b: { bodies: ["block"] } }, within: { least: 0 } },
      },
      { ...goalOnValue({ id: "opens", at: atMoment("open"), body: name, of: "joint", axis: "way", value: start, spread: 0 }), approach: { from: atMoment("ready") } },
    ],
  };
};

/** Play a staging until no step asks for other times, with everything that was asked on the way. */
const play = (staging: IAutoMovieStaging): { readonly ready: number; readonly detail: string } => {
  const told: string[] = [];
  const passes: IPasses = { ...bindPasses(), tell: ({ reason }) => { told.push(reason); } };
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const ways = valueOf(layWays({ passes, ...declared }));
  const solve = (state: IPassState): IAutoMovieStagingResult<ITimed> => setTimes({ passes, ...declared, ways, state });
  let state: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
  let timed: ITimed = valueOf(solve(state));
  const trace: unknown[] = [];
  for (;;) {
    const answer: ReturnType<typeof playSteps> = playSteps(timed, state, solve);
    trace.push({
      seconds: [...timed.schedule.seconds], open: timed.open, counts: [...state.counts], found: state.durations.map(({ statement, bound: { from, to, least } }) => [statement, from, to, least]),
      ...(answer.type === "again" ? {} : { rounds: answer.rounds, bodies: answer.movement.pieces.map(({ interval, coordinates }) => [interval, coordinates.map((one) => one?.coefficients)]) }),
    });
    if (answer.type !== "again") break;
    ({ timed, state } = answer);
  }
  const ready: number = declared.staging.statements.find(({ address }) => address.path[0] === "ready")!.from;
  return { ready: timed.schedule.seconds[ready]!, detail: JSON.stringify({ told, trace }) };
};

describe("A moment that comes as early as it may", (): void => {
  test.each(MEMBERS)("a $name that is clear at first does not put it off, wherever its joint rests", (member): void => {
    const failures: string[] = member.rests.flatMap((rest): readonly string[] => {
      const { ready, detail } = play(stage(member, rest));
      // Two seconds within the tolerance of the staging are one.
      return ready <= TRIAL_SETTING.tolerance.time + 1e-9 ? [] : [`With a rest at ${rest} it comes at ${ready} s: ${detail}`];
    });
    assert.deepEqual(failures, []);
  });
});
