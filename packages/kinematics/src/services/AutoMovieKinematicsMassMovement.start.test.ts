import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../internal/curve-writing/standCurve";
import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { near } from "../internal/test/trial/near";
import { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";
import { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";

type IContact = AutoMovieKinematicsMassMovement.IContact;
type IPhase = AutoMovieKinematicsMassMovement.IPhase;

const FALL: number = 9.81;

/** Metres from the ground to the centre of the mass. */
const HEIGHT: number = 0.5;

const still = { x: 0, y: 0, z: 0 };

/** A foot under an ankle that stands at a place of the ground. It bears at each of these distances ahead of the ankle. */
const foot = (relation: number, x: number, z: number, ahead: readonly number[]): IContact => ({
  at: {
    relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.8, most: null, share: null, force: null, habit: null, pull: null,
    corners: ahead.map((one) => ({ x, y: 0, z: z + one })),
  },
  moves: null,
});

/**
 * Move a mass of 10 kg that rests over the origin to a place ahead of it, and lower by some metres if they are given.
 *
 * @param held Number of a phase in which a contact at the root keeps the mass where it is wanted.
 */
const lead = (phases: readonly (readonly [end: number, ...contacts: IContact[]])[], second: number, ahead: number, lower: number | null = null, held: number | null = null) => {
  const along = [
    { direction: { x: 0, y: 0, z: 1 }, place: ahead },
    ...(lower === null ? [] : [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT - lower }]),
  ];
  const answer = acceptStaged(AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -FALL, z: 0 }, holds: [], tolerance: 1e-3,
    groups: [{
      bodies: Int32Array.of(0), start: { centre: { x: 0, y: HEIGHT, z: 0 }, velocity: still }, end: null,
      phases: phases.map(([end, ...contacts], phase): IPhase => ({
        phase, interval: { start: phases[phase - 1]?.[0] ?? 0, end }, mass: 10, contacts, applied: [], inner: null,
        ...(phase === held ? { leads: [{ way: standCurve("place", [0, HEIGHT, ahead], { start: phases[phase - 1]?.[0] ?? 0, end }), open: [{ x: 0, y: 1, z: 0 }] }] } : {}),
      })),
      wishes: [{ second, along, statement: 7, rank: 1000, weight: 1 }],
    }],
  })).groups[0]!;
  return {
    missed: answer.missed[0]!,
    read: (moment: number): number => evaluateStagedCurve(answer.masses.find(({ interval }) => moment <= interval.end)!.centre, moment)[2]!,
    /** Metres by which the load lies inside what the contacts bear. */
    reserve: (moment: number): number => {
      const { centre, load, mass } = answer.masses.find(({ interval }) => moment <= interval.end)!;
      const [place, force, turning] = [centre, load!.force, load!.moment].map((curve) => {
        const [x, y, z] = evaluateStagedCurve(curve, moment);
        return { x: x!, y: y!, z: z! };
      });
      return acceptStaged(AutoMovieKinematicsMassSupport.measure({
        mass, gravity: { x: 0, y: -FALL, z: 0 }, centre: place!, turning: turning!, force: still, moment: still, tolerance: 1e-3, loads: false,
        acceleration: { x: force!.x / mass, y: force!.y / mass - FALL, z: force!.z / mass },
        contacts: phases.find(([end]) => moment <= end)!.slice(1).map((one) => (one as IContact).at),
      })).reserve;
    },
  };
};

/** Both feet stand at the begin, one of them is lifted and comes down a step ahead. */
const step = (ahead: readonly number[], lower: number | null = null) => {
  const [left, right, landed] = [foot(0, 0.1, 0, ahead), foot(1, -0.1, 0, ahead), foot(2, -0.1, 0.16, ahead)];
  return lead([[0.35, left, right], [0.74, left], [1.045, left, landed], [1.5, landed]], 1.045, 0.16, lower);
};

test("a mass gets over its first step on feet with a heel, and tells its miss over points", (): void => {
  // To fall forward its load has to lie behind it, so it begins on the heel.
  const { missed, read } = step([-0.05, 0.15]);
  assert.ok(missed <= 0.001, `it misses the step by ${missed} m`);
  near(read(1.045), 0.16, 0.001, "place over the foot that has landed");
  // No load lies behind a point under a mass at rest, so it cannot set off at all.
  assert.ok(step([0]).missed > 0.001, "a mass sets off from points under it");
});

test.each([null, 0.02, 0.04])("a mass that sets off for its first step presses inside its feet from the begin on, also where it gets %s m lower", (lower): void => {
  const { reserve } = step([-0.05, 0.15], lower);
  const told: readonly (readonly [number, number])[] = Array.from({ length: 148 }, (_, index) => [(index + 1) / 100, reserve((index + 1) / 100)]);
  assert.ok(told.every(([, one]) => one >= -0.001), JSON.stringify(told.map(([, one]) => Math.round(10000 * one))));
});

test("a mass is on its seat where the seat begins or ends to bear, although the soles alone would not bear it there", (): void => {
  const seat = (z: number): IContact => foot(1, 0, z, [-0.05, 0.05]);
  // The sole begins 0.15 m ahead of the middle of the seat, and in the other case 0.2 m ahead of it.
  const [rises, sits] = [
    // No load on the seat gives the speed that such soles need, and none on the soles a speed that the seat could stop. So its contact alone keeps the mass there.
    lead([[1, foot(0, 0, 0.2, [-0.05, 0.05]), seat(0)], [2, foot(0, 0, 0.2, [-0.05, 0.05])]], 1, 0, null, 0),
    lead([[1, foot(0, 0, 0, [-0.05, 0.05])], [2, foot(0, 0, 0, [-0.05, 0.05]), seat(-0.25)]], 1, -0.25, null, 1),
  ];
  for (const [{ missed, read }, place] of [[rises, 0], [sits, -0.25]] as const) {
    near(read(1), place, 0.001, "place on the seat");
    assert.ok(missed <= 0.001, `it misses the seat by ${missed} m`);
  }
  // It comes to its seat with the speed of the seat, so nothing takes it off there afterwards.
  for (const second of [1.01, 1.1, 1.33, 1.67, 1.9, 2]) near(sits.read(second), -0.25, 0.001, `place on the seat at ${second} s`);
  near((sits.read(1) - sits.read(0.995)) / 0.005, 0, 0.05, "speed at which it comes to the seat");
  for (const second of [0.1, 0.5, 0.9]) near(rises.read(second), 0, 0.001, `place on the seat at ${second} s`);
  near((rises.read(1.005) - rises.read(1)) / 0.005, 0, 0.05, "speed at which it leaves the seat");
});

test("a time that is cut while the same contact bears moves the mass as the whole one", (): void => {
  const point: IContact = foot(0, 0, 0, [0]);
  const [whole, cut] = [lead([[2, point]], 1, 0.1), lead([[0.5, point], [2, point]], 1, 0.1)];
  near(cut.missed, whole.missed, 0.001, "miss of the wish");
  for (const second of [0.25, 0.5, 0.75, 1, 1.5]) near(cut.read(second), whole.read(second), 0.001, `place at ${second} s`);
});
