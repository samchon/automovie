import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStaging, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import type { ILeg } from "../leg-solving/ILeg";
import type { ILegAsked } from "../leg-solving/ILegAsked";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPassState } from "../leg-solving/IPassState";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { finishMovement } from "../leg-solving/finishMovement";
import { playSteps } from "../leg-solving/playSteps";
import type { IMassState } from "../mass-leading/IMassState";
import { massOver } from "../mass-leading/massOver";
import { setTimes } from "../schedule-setting/setTimes";
import { writeEvents } from "../staged-motion/writeEvents";
import { momentKeys } from "../staging-opening/momentKeys";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { eventsOfImpacts } from "../strike-resolving/eventsOfImpacts";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { JUMPING_BODIES } from "../test/support/JUMPING_BODIES";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";

/**
 * Second at which the push is called off, before the takeoff at 0.65 s.
 *
 * To fly 0.2 s and land as high, a body leaves with 0.1 s of its weight, 0.98 m/s. Legs that lengthen by
 * 0.07 m reach that from rest no slower than in 0.14 s, so the push begins about 0.51 s and not in the crouch at 0.4 s.
 */
const CUT = 0.6;

type Jumping = (typeof JUMPING_BODIES)[number];

describe("A push that is called off before it leaves the ground", (): void => {
  for (const jumping of JUMPING_BODIES) {
    // Cut the same two-foot push on the floor and in the world, with two different end times.
    const horizons = jumping.soles.length === 2 ? [1.4, 2.1] : [1.4];
    for (const end of horizons)
      for (const ground of [true, false])
        test(`${jumping.name} falls as its mass moves when nothing bears it any more (ground ${ground}, end ${end})`, () => {
          checkFall(jumping, end, ground);
        });
  }

  test("a body with solid legs is not launched and comes to stand on them", (): void => {
    const jumping: Jumping | undefined = JUMPING_BODIES.find((one) => {
      const soles: ReadonlySet<string> = linksOfSoles(one);
      return one.rig.links.every(({ id, solids }) => !soles.has(id) || solids.length > 0);
    });
    assert.ok(jumping !== undefined);
    inspect(play(jumping), ({ before, after, bears }) => {
      const { centre, velocity } = before(CUT, "left");
      assert.ok(velocity.y > 0, "the push has begun");
      // Its legs stop at once and it still rises. Its weight alone takes that speed and brings it back in this time.
      const back: number = (-2 * velocity.y) / TRIAL_SETTING.gravity.y;
      for (const second of [CUT + back, 0.85, 1.1, 1.3])
        assert.ok(bears(second) > 0, `the ground bears it at ${second} s`);
      // Nothing reads the body any more, so its legs take the rest of the staging to straighten.
      const [stands, still] = [after(1.35, "right"), after(1.4, "left")];
      const { distance, time } = TRIAL_SETTING.tolerance;
      for (const second of [CUT + time, 0.61, 0.65, 0.7, 0.75, 0.8, 0.85])
        assert.ok(after(second, "right").velocity.y <= velocity.y, `it never rises faster than at the cut, at ${second} s`);
      assert.ok(stands.centre.y > centre.y - distance, "it does not sink");
      for (const axis of ["x", "y", "z"] as const)
        near(still.centre[axis], stands.centre[axis], distance, `it rests along ${axis}`);
    });
  });
});

function checkFall(jumping: Jumping, end: number, ground: boolean): void {
  const soles = linksOfSoles(jumping);
  const links: IAutoMovieRig["links"] = jumping.rig.links.map((link) => soles.has(link.id) ? { ...link, solids: [] } : link);
  inspect(play({ ...jumping, rig: { ...jumping.rig, links } }, end, ground), ({ before, after, reaction, soleHeights }) => {
    const { centre, velocity, mass } = before(CUT, "left");
    assert.ok(velocity.y > 0, "the push has begun");
    const { gravity, tolerance } = TRIAL_SETTING;
    // A leg that stretches out needs a joint faster than it may be near the takeoff. Up to the cut it still stands.
    for (const second of [0.45, 0.5, 0.55, 0.58, CUT])
      for (const height of soleHeights(second)) near(height, 0, tolerance.distance, `height of a sole at ${second} s`);
    // A velocity error over the whole observation must fit within the distance budget.
    const elapsed = 1.1 - CUT;
    const touches = ground && jumping.soles.length !== 2;
    for (const passed of [0, 0.1, 0.25, elapsed]) {
      const { centre: there, velocity: speed } = after(CUT + passed, "right");
      for (const [index, axis] of (["x", "y", "z"] as const).entries()) {
        const { impulse, moment } = reaction(CUT + passed, index);
        // Even without the soles, the upper legs and the drive's box
        // eventually hit the ground. No support acts before 0.85 s.
        if (touches && passed === elapsed) {
          if (axis === "y") assert.ok(impulse > 0 && moment > 0, "the floor arrests the fall");
        } else {
          assert.equal(impulse, 0);
          assert.equal(moment, 0);
        }
        near(there[axis] - moment / mass, centre[axis] + velocity[axis] * passed + gravity[axis] * passed * passed / 2, tolerance.distance, `${axis} ${passed} s behind the cut`);
        near(speed[axis] - impulse / mass, velocity[axis] + gravity[axis] * passed, tolerance.distance / elapsed, `speed along ${axis} after ${passed} s`);
      }
    }
    const later = after(1.1, "right");
    // The four-foot stance is centred 0.5 m ahead of the root.
    const middle = jumping.soles.reduce((sum, [, , z]) => sum + z, 0) / jumping.soles.length;
    assert.ok(later.centre.z - middle < 0.2, "no travel to the canceled landing");
    assert.ok(Math.abs(later.centre.z - centre.z) < 0.2, "less than 0.2 m of travel after the cut");
    assert.ok(later.centre.y < centre.y, "no launch after the cut");
  });
}

/** Only a failure calls for the extra poses, loads and speeds. */
function inspect(result: IPlayedCut, check: (input: IPlayedCut) => void): void {
  try {
    check(result);
  } catch (error) {
    if (error instanceof Error) throw new Error(`${error.message}\n${result.facts()}`, { cause: error });
    throw error;
  }
}

/** Ids of the links on which a body stands. */
function linksOfSoles({ rig, soles }: Jumping): ReadonlySet<string> {
  return new Set(soles.map(([sole]) => {
    const on = rig.sites?.find(({ id }) => id === sole)?.on;
    assert.ok(on?.type === "link");
    return on.id;
  }));
}

/** Crouch and push off for a jump that is called off, played in the two legs beside the cut. */
function play(jumping: Jumping, horizon = 1.4, ground = true): IPlayedCut {
  const jumper = ground ? 1 : 0;
  const { rig, height, soles, yaw } = jumping;
  const { id } = rig;
  const contacts = (name: string, during: ReturnType<typeof spanOf>) => soles.map(([site, x, z]) =>
    meetAt(`${name}-${site}`, during, offsetFrom(ground ? onBody("ground", "floor") : TRIAL_WORLD, { x, y: 0, z }, turnBy("y", yaw)), onBody(id, site)));
  const rootAt = (name: string, at: string, sinks: number) =>
    goalOnPlace(name, atMoment(`../${at}`), onBody(id), { x: 0, y: height - sinks, z: 0 });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "cut-push", end: atMoment("end"),
    bodies: [...(ground ? [placeGround()] : []), placeBody(id, rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: 0 } } })],
    statements: [
      momentAt("begin", 0), momentAt("low", 0.4), momentAt("cut", CUT), momentAt("leave", 0.65),
      momentAt("land", 0.85), momentAt("absorbed", 1.1), momentAt("end", horizon),
      {
        type: "group", id: "jump", until: atMoment("cut"),
        statements: [
          ...contacts("leaves", spanOf(atMoment("../begin"), atMoment("../leave"))),
          ...contacts("lands", spanOf(atMoment("../land"), atMoment("../end"))),
          rootAt("sinks", "low", 0.12), rootAt("yields", "absorbed", 0.12), rootAt("stands", "end", 0),
        ],
      },
    ],
  };
  const told: string[] = [];
  const passes: IPasses = { ...bindPasses(), tell: ({ reason }) => { told.push(reason); } };
  const declared = acceptStaged(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const state: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
  const playLeg = (leg: ILeg, open: ILegAsked["open"], end: number): { readonly timed: ITimed; readonly movement: IMovement } => {
    const timed: ITimed = acceptStaged(setTimes({ passes, ...declared, ways: [], state, leg }));
    const played = playSteps({ ...timed, passes }, state, null, { open, ends: () => end });
    assert.ok(played.type === "played");
    return { timed, movement: played.movement };
  };

  const first: ILeg = { second: -Infinity, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [] };
  const front = playLeg(first, () => ({ moment: 0, bodies: new Set(staging.bodies.map((_, index) => index)), state: null, finished: null, loose: [] }), CUT);
  const { cut, schedule: { seconds } } = front.timed;
  assert.equal(seconds[cut!], CUT);
  const keys: readonly string[] = momentKeys(declared.staging);
  const second: ILeg = {
    ...first, second: CUT, by: keys[cut!]!,
    passed: new Map(keys.flatMap((key, moment) => (seconds[moment]! <= CUT ? [[key, seconds[moment]!] as const] : []))),
  };
  const bodies: ReadonlySet<number> = new Set([jumper]);
  const finished: IMovement = finishMovement(front.movement, bodies, CUT);
  const behind = playLeg(second, () => ({ moment: cut!, bodies, state: null, finished, loose: [] }), Infinity);

  const { timed, movement } = behind;
  const events = writeEvents(
    timed.staging, timed.schedule, { start: 0, end: horizon },
    eventsOfImpacts(timed, movement.pieces, horizon),
    new Int32Array(timed.staging.statements.length).fill(-1),
    (finding) => assert.fail(finding.reason),
  );
  // The named instants survive the cut. No new contact begins at the planned landing.
  const contactsAt = events.filter(({ statement }) => statement.path[0] === "jump");
  assert.equal(contactsAt.filter(({ kind, second }) => kind === "end" && second === CUT).length, soles.length);
  assert.deepEqual(contactsAt.filter(({ second }) => second > CUT), []);
  assert.deepEqual(events.filter(({ kind }) => kind === "impact"), []);

  const massIn = ({ timed, movement }: typeof front) => (at: number, side: "left" | "right"): IMassState =>
    acceptStaged(massOver(timed, movement.pieces, [jumper])(at, side));
  const [before, after] = [massIn(front), massIn(behind)];
  const bears = (at: number): number => {
    const force: Float64Array = new Float64Array(3);
    return behind.movement.runs.flatMap(({ run }) => run.loads).filter(({ body }) => ground && body === 0).reduce((sum, load) => {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(load.force, at, "right", force, null, 0);
      return sum - force[1]!;
    }, 0);
  };
  // The floor's average force includes the impacts. Remove their uniform
  // shares and apply each once at its actual second, even inside a frame.
  const reaction = (second: number, axis: number) => {
    let impulse = 0;
    let moment = 0;
    for (const { run } of behind.movement.runs)
      for (const { body, force, impulses } of run.loads) {
        if (!ground || body !== 0) continue;
        for (const { frame, second: at, impulse: vector } of impulses) {
          const from: number = force.times[frame]!;
          const to: number = force.times[frame + 1]!;
          const start: number = Math.max(CUT, from);
          const stop: number = Math.min(second, to);
          if (stop <= start) continue;
          const value: number = [vector.x, vector.y, vector.z][axis]!;
          const share: number = value * ((stop - start) / (to - from));
          impulse += share;
          moment += share * (second - (start + stop) / 2);
          if (start <= at && at <= stop) {
            impulse -= value;
            moment -= value * (second - at);
          }
        }
        for (let index = 0; index + 1 < force.times.length; ++index) {
          const start = Math.max(CUT, force.times[index]!);
          const stop = Math.min(second, force.times[index + 1]!);
          if (stop <= start) continue;
          const push = -force.coefficients[12 * index + 4 * axis]! * (stop - start);
          impulse += push;
          moment += push * (second - (start + stop) / 2);
        }
      }
    return { impulse, moment };
  };
  /** How deep the round lower ends of the legs lie in the ground, and how fast the joints turn. */
  const legsIn = ({ timed: { passes: own, staging: read }, movement }: typeof front) => (at: number, side: "left" | "right") => {
    const pose = acceptStaged(readPose({ passes: own, staging: read, pieces: movement.pieces, bodies: [jumper], second: at, side }));
    const standing: ReadonlySet<string> = linksOfSoles(jumping);
    const feet = soles.map(([site]) => {
      const on = rig.sites!.find(({ id }) => id === site)!.on;
      assert.ok(on.type === "link");
      return { site, link: read.bodies[jumper]!.rig.links.findIndex(({ id }) => id === on.id), transform: on.frame };
    });
    const sites = acceptStaged(placeFramesIn({
      passes: own, staging: read, pose, relations: [],
      frames: feet.map(({ link, transform }) => ({ type: "fixed", body: jumper, link, site: -1, transform })),
    }));
    const ends = rig.links.flatMap((link) => (standing.has(link.id) ? link.solids : []).flatMap((solid) => (solid.kind === "capsule"
      ? [{ link: read.bodies[jumper]!.rig.links.findIndex(({ id: name }) => name === link.id), solid }]
      : [])));
    const placed = acceptStaged(placeFramesIn({
      passes: own, staging: read, pose, relations: [],
      frames: ends.map(({ link, solid: { transform, halfLength } }) => ({
        type: "fixed", body: jumper, link, site: -1,
        transform: { ...transform, position: { ...transform.position, y: transform.position.y - halfLength } },
      })),
    }));
    return {
      at, side, depths: placed.map(({ at: { position } }, index) => ends[index]!.solid.radius - position.y),
      normalSpeeds: placed.map(({ velocity }) => velocity?.linear.y),
      feet: sites.map(({ at: { position }, velocity }, i) => {
        const { site, link } = feet[i]!;
        const bottom = ends.findIndex((end) => end.link === link);
        const centre = placed[bottom];
        if (!centre?.velocity) return { site, link, position, velocity };
        const { linear, angular } = centre.velocity;
        const radius = ends[bottom]!.solid.radius;
        // The surface point is below the cap centre in world axes.
        const surface = {
          x: linear.x + AutoMovieGeometryMath.radians(angular.z) * radius,
          y: linear.y,
          z: linear.z - AutoMovieGeometryMath.radians(angular.x) * radius,
        };
        return { site, link, position, velocity, surface };
      }),
      root: pose.bodies[0]!.velocity!.linear.y, rates: Array.from(pose.bodies[0]!.rates!),
    };
  };
  const [legsBefore, legsAfter] = [legsIn(front), legsIn(behind)];
  function firstReactions() {
    const floor = behind.movement.runs.flatMap(({ run }) =>
      run.loads.flatMap(({ body, impulses }) => ground && body === 0 ? impulses : []))
      .filter(({ second }) => CUT <= second && second <= 0.61)
      .sort((a, b) => a.second - b.second);
    const first = floor[0]?.second;
    const times = [...new Set([CUT, ...floor.map(({ second }) => second), 0.61])];
    return {
      contacts: behind.movement.runs.flatMap(({ run }) =>
        run.events.filter(({ second }) => CUT <= second && second <= 0.61)),
      floor,
      atFirst: first === undefined ? [] : [legsAfter(first, "left"), legsAfter(first, "right")],
      balance: times.slice(1).map((end, i) => {
        const start = times[i]!;
        const from = after(start, "right");
        const left = after(end, "left").velocity.y;
        const right = after(end, "right").velocity.y;
        const impulse = reaction(end, 1).impulse - reaction(start, 1).impulse;
        const acceleration = (right - from.velocity.y) / (end - start);
        return {
          start, end, from: from.velocity.y, left, right, acceleration, impulse,
          expected: TRIAL_SETTING.gravity.y + impulse / (from.mass * (end - start)),
          unexplained: from.mass * (right - from.velocity.y - TRIAL_SETTING.gravity.y * (end - start)) - impulse,
        };
      }),
    };
  }
  return {
    before, after, bears, reaction,
    soleHeights: (second) => legsBefore(second, "left").feet.map(({ position }) => position.y),
    facts: () => JSON.stringify({
      support: firstReactions(),
      legs: [legsBefore(CUT, "left"), ...[0, 0.001, 0.005, 0.01, 0.05].map((passed) => ({
        ...legsAfter(CUT + passed, "right"), vertical: reaction(CUT + passed, 1),
      }))],
      bears: [0, 0.001, 0.002, 0.005, 0.01].map((passed) => bears(CUT + passed)), speeds: [0.001, 0.005, 0.01].map((passed) => after(CUT + passed, "right").velocity.y),
      masses: [0.4, 0.5].map((at) => stateOf(before(at, "left"))).concat([CUT, 0.65, 0.7, 0.85, 1.1].map((at) => stateOf(after(at, "right")))),
      led: behind.movement.led, moved: behind.movement.masses.map(({ interval }) => interval),
      runs: behind.movement.runs.map(({ run }) => ({
        interval: run.interval,
        floor: run.loads.filter(({ body }) => ground && body === 0).flatMap(({ impulses }) => impulses),
      })), told,
    }),
  };
}

function stateOf({ centre, velocity }: IMassState): readonly IAutoMovieVector3[] {
  return [centre, velocity];
}

/** How the mass of the body moves in each of both legs, with what explains a miss. */
interface IPlayedCut {
  readonly before: (second: number, side: "left" | "right") => IMassState;
  readonly after: (second: number, side: "left" | "right") => IMassState;

  /** Newtons with which the ground pushes up what moves by itself behind the cut. */
  readonly bears: (second: number) => number;
  /** Opposite of the floor's impulse and its time integral since the cut, in N s and N s squared. */
  readonly reaction: (second: number, axis: number) => { readonly impulse: number; readonly moment: number };
  /** Metres above the ground at which each site that bears stands before the cut. */
  readonly soleHeights: (second: number) => readonly number[];
  readonly facts: () => string;
}
