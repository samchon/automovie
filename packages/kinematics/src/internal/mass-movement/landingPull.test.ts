import type { IAutoMovieResolvedMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { near } from "../test/trial/near";

const FALL = 9.81;
/** Seconds in the air. The mass comes down as fast as it went up. */
const FLIGHT = 0.4;
/** Part of the weight that stays on the ground while a mass comes to rest, without the rounding of a load. */
const BORNE = 1 / 3 - 1e-6;

/** Masses at heights of their own, over regions of their own. */
const BODIES = [
  { name: "a small machine", mass: 20, height: 0.52, half: 0.25 },
  { name: "a person", mass: 72, height: 0.9, half: 0.12 },
  { name: "a heavy animal", mass: 2000, height: 1.9, half: 0.8 },
] as const;

describe("A landing whose end follows soon", (): void => {
  test.each(BODIES)("$name goes on down, because its contacts only push", (body): void => {
    const masses = land(body, 0.15);
    for (const force of forcesOf(masses)) assert.ok(force >= BORNE * body.mass * FALL, `the ground gives ${force} N`);
    // At rest after 0.15 s from 1.962 m/s with a third of the weight at the last second: (2 v T - 2 g T² / 3) / 6 lower.
    near(heightAt(masses, FLIGHT + 0.15), body.height - 0.0736, 1e-3, "end");
  });

  test("a short stop keeps the braking load at both edges at every mass", (): void => {
    for (const body of BODIES)
      for (const duration of [0.125, 0.175]) {
        const masses = land(body, duration);
        const forces = forcesOf(masses);
        const weight = body.mass * FALL;
        for (const force of forces) assert.ok(force >= BORNE * weight);
        near(forces[0]! / weight, 1 / 3, 1e-3, "weight when braking starts");
        near(forces.at(-1)! / weight, 1 / 3, 1e-6, "weight when braking ends");
        const speed = FALL * FLIGHT / 2;
        const drop = speed * duration / 3 - FALL * duration * duration / 9;
        near(heightAt(masses, FLIGHT + duration), body.height - drop, 1e-9, "stopping height");
      }
  });

  test.each(BODIES)("$name that goes on along the ground is held by friction to the end", (body): void => {
    for (const [aside, upward] of loadsOf(land(body, 1.2, undefined, 0.2)))
      assert.ok(Math.abs(aside) <= 0.6 * upward, `${aside} N along the ground under ${upward} N`);
  });

  test.each(BODIES)("$name comes back to its height when there is time", (body): void => {
    const masses = land(body, 1.2);
    for (const force of forcesOf(masses)) assert.ok(force >= 0, `the ground pulls with ${force} N`);
    near(heightAt(masses, FLIGHT + 1.2), body.height, 1e-3, "end");
  });

  test("a stated height stays, however short the time is", (): void => {
    const [body] = BODIES;
    near(heightAt(land(body, 0.15, body.height), FLIGHT + 0.15), body.height, 1e-3, "end");
  });
});

describe("A mass whose reach falls soon", (): void => {
  test.each(BODIES)("$name is as low before as its weight needs to bring it down in time", (body): void => {
    const masses = shorten(body, null);
    for (const force of forcesOf(masses)) assert.ok(force >= BORNE * body.mass * FALL, `the ground gives ${force} N`);
    // From rest to rest a mass that leaves a third of its weight on the ground gets g T² / 9 down, 0.068 m.
    near(heightAt(masses, 1), Math.min(body.height, 0.86 * body.height + (FALL * 0.0625) / 9), 1e-3, "before");
    near(heightAt(masses, 1.25), 0.86 * body.height, 1e-3, "after");
  });

  test("one that its contacts hold down stays as high as it was until then", (): void => {
    const [body] = BODIES;
    near(heightAt(shorten(body, Infinity), 1), body.height, 1e-3, "before");
  });
});

/** Stand for a second and a quarter, and then on chains that are 14 percent shorter. */
function shorten({ mass, height, half }: typeof BODIES[number], pull: number | null): readonly IAutoMovieResolvedMass[] {
  const phase = { mass, applied: [], inner: null, contacts: [standOn(half, pull)] };
  const reaches: readonly AutoMovieKinematicsMassMovement.IReach[] = [{
    span: 0.86 * height, fixed: true,
    middle: { kind: "place",width: 3, times: Float64Array.of(1.25, 2.5), coefficients: new Float64Array(12) },
  }];
  return acceptStaged(AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -FALL, z: 0 }, holds: [], tolerance: 1e-3,
    groups: [{
      bodies: Int32Array.of(0), wishes: [], end: null,
      start: { centre: { x: 0, y: height, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: [
        { ...phase, phase: 0, interval: { start: 0, end: 1 } },
        { ...phase, phase: 1, interval: { start: 1, end: 1.25 } },
        { ...phase, phase: 2, interval: { start: 1.25, end: 2.5 }, reaches },
      ],
    }],
  })).groups[0]!.masses;
}

/** A level region under the mass. */
function standOn(half: number, pull: number | null): AutoMovieKinematicsMassMovement.IContact {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ x: x! * half, y: 0, z: z! * half }));
  return { at: { relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull, corners }, moves: null };
}

function land({ mass, height, half }: typeof BODIES[number], lasts: number, ends?: number, along: number = 0): readonly IAutoMovieResolvedMass[] {
  const still = { x: 0, y: 0, z: 0 };
  const phase = { mass, applied: [], inner: null };
  return acceptStaged(AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -FALL, z: 0 }, holds: [], tolerance: 1e-3,
    groups: [{
      bodies: Int32Array.of(0), wishes: [],
      start: { centre: { x: 0, y: height, z: 0 }, velocity: { x: along, y: (FALL * FLIGHT) / 2, z: 0 } },
      end: ends === undefined ? null : { centre: { x: 0, y: ends, z: 0 }, velocity: still },
      phases: [
        { ...phase, phase: 0, interval: { start: 0, end: FLIGHT }, contacts: [] },
        {
          ...phase, phase: 1, interval: { start: FLIGHT, end: FLIGHT + lasts },
          contacts: [standOn(half, null)],
        },
      ],
    }],
  })).groups[0]!.masses;
}

const heightAt = (masses: readonly IAutoMovieResolvedMass[], second: number): number =>
  evaluateStagedCurve(masses.find(({ interval }) => second <= interval.end)!.centre, second)[1]!;

/** What the contacts give upward, over the whole time behind the landing. */
function forcesOf(masses: readonly IAutoMovieResolvedMass[]): readonly number[] {
  return loadsOf(masses).map(([, upward]) => upward);
}

/** What they give along the ground and upward. */
function loadsOf(masses: readonly IAutoMovieResolvedMass[]): readonly (readonly [aside: number, upward: number])[] {
  return masses.flatMap(({ load, interval: { start, end } }) => load === null
    ? []
    : Array.from({ length: 33 }, (_, index) => {
        const force = evaluateStagedCurve(load.force, start + (index * (end - start)) / 32);
        return [force[0]!, force[1]!] as const;
      }));
}
