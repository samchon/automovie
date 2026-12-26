import type { IAutoMovieResolvedMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { near } from "../test/trial/near";

const FALL = 9.81;
const FRICTION = 0.6;

/** Masses at heights of their own, over regions of their own. */
const BODIES = [
  { name: "a small machine", mass: 20, height: 0.52, half: 0.25 },
  { name: "a person", mass: 72, height: 0.9, half: 0.2 },
  { name: "a heavy animal", mass: 2000, height: 1.9, half: 0.8 },
] as const;

/** Seconds of the first phase, and seconds in which the mass gets to its place. */
const [SHORT, WHOLE] = [0.02, 1.6];

test.each(BODIES)("$name sets off no harder when a phase ends just after its begin", (body): void => {
  for (const masses of [move(body, [], false), move(body, [SHORT], false)]) stays(body, masses);
});

test.each(BODIES)("$name that lays something down on a high place just until then does not jump to where it stands", (body): void => {
  stays(body, move(body, [SHORT], true));
});

test.each(BODIES)("$name stands as high as it began while its legs reach that far, and lower by what shorter ones lack", ({ mass, height, half }): void => {
  // Legs from above both feet to the mass. At this length they are straight.
  const straight = Math.sqrt(height * height + half * half);
  for (const [length, expected] of [
    [straight + 0.01, height], [straight, height], [0.98 * straight, Math.sqrt(0.9604 * straight * straight - half * half)],
  ] as const) {
    const reaches: readonly AutoMovieKinematicsMassMovement.IReach[] = [-half, half].map((x) => ({
      span: length, fixed: true,
      middle: { kind: "place", width: 3, times: Float64Array.of(0, 4), coefficients: Float64Array.of(x, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
    }));
    const phases = [[0, 2], [2, 4]].map(([start, end], phase) => ({
      mass, applied: [], inner: null, phase, contacts: stands(half), interval: { start: start!, end: end! }, reaches: phase === 0 ? [] : reaches,
    }));
    const [first, last] = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity: { x: 0, y: -FALL, z: 0 }, holds: [], tolerance: 1e-3,
      groups: [{ bodies: Int32Array.of(0), end: null, wishes: [], start: { centre: { x: 0, y: height, z: 0 }, velocity: { x: 0, y: 0, z: 0 } }, phases }],
    })).groups[0]!.masses.reduce<readonly IAutoMovieResolvedMass[]>((ends, one) => [ends[0] ?? one, one], []);
    near(evaluateStagedCurve(first!.centre, 0)[1]!, height, 1e-12, "begin");
    near(evaluateStagedCurve(last!.centre, 4)[1]!, expected, 1e-9, `end on legs of ${length} m`);
  }
});

test.each(BODIES)("$name keeps its root at its height while a limb that is raised brings the mass up, and a stated height counts", ({ mass, height, half }): void => {
  const most = height / 20;
  // Up over the root within the first second, from rest to rest.
  const rises = [[height / 3, 0, 3 * most, -2 * most], [height / 3 + most, 0, 0, 0]] as const;
  for (const stated of [null, height]) {
    const masses = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity: { x: 0, y: -FALL, z: 0 }, holds: [], tolerance: 1e-3,
      groups: [{
        bodies: Int32Array.of(0), end: null, start: { centre: { x: 0, y: height, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
        wishes: stated === null ? [] : [{ statement: 0, second: 2, rank: 100, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: stated }] }],
        phases: rises.map((rise, phase) => ({
          mass, applied: [], inner: null, phase, contacts: stands(half), interval: { start: phase, end: phase + 1 },
          rise: { kind: "place", width: 3, times: Float64Array.of(phase, phase + 1), coefficients: Float64Array.of(0, 0, 0, 0, ...rise, 0, 0, 0, 0) },
        })),
      }],
    })).groups[0]!.masses;
    const heightAt = (second: number): number => evaluateStagedCurve(masses.find(({ interval }) => second <= interval.end)!.centre, second)[1]!;
    if (stated !== null) near(heightAt(2), stated, 1e-9, "a stated height");
    else for (const [second, part] of [[0, 0], [0.5, 0.5], [1, 1], [2, 1]] as const)
      near(heightAt(second), height + part * most, 1e-3, `at ${second} s`);
  }
});

test.each(BODIES.flatMap((body) => [5, 8].map((times) => ({ ...body, times }))))("$name that is wanted beyond its support comes to the border of it and back, $times times of its pendulum apart", ({ mass, height, half, times }): void => {
  const time = times * Math.sqrt(height / FALL);
  const wishes = [0, 1.2 * half, 0].map((place, statement) => ({
    statement, second: (statement + 1) * time, rank: 100, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place }],
  }));
  const { masses, missed } = acceptStaged(AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -FALL, z: 0 }, holds: [], tolerance: 1e-3,
    groups: [{
      bodies: Int32Array.of(0), end: null, wishes, start: { centre: { x: 0, y: height, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: [{ mass, applied: [], inner: null, phase: 0, contacts: stands(half), interval: { start: 0, end: 3 * time } }],
    }],
  })).groups[0]!;
  assert.deepEqual([missed[0]! <= 1e-3, missed[2]! <= 1e-3], [true, true], String(missed));
  near(missed[1]!, 0.2 * half, half / 20, "what the wish lacks");
  for (const { centre, load, interval: { start, end } } of masses)
    for (let index = 0; index <= 64; ++index) {
      const second = start + (index * (end - start)) / 64;
      const [x, y] = evaluateStagedCurve(load!.force, second);
      const place = evaluateStagedCurve(centre, second)[0]!;
      // In eight times of its pendulum it comes to the border but for a part of the tolerance, so it takes no run before.
      if (times === 8 && second <= time / 2) near(place, 0, half / 50, `at ${second} s of ${time} to the first wish`);
      const under = place - height * x! / y!;
      // The cubics between two knots of a lean give its load to a two-hundredth.
      assert.ok(Math.abs(under) <= half * 1.005 + 1e-3, `load at ${under} of ${half} m at ${second} s`);
    }
});

/** Both feet of a body, to each side of its middle. */
function stands(half: number): readonly AutoMovieKinematicsMassMovement.IContact[] {
  return [-half, half].map((x, relation) => bearing(relation, x, 0, half));
}

/** The edge of a foot that pushes upward. */
function bearing(relation: number, x: number, y: number, half: number): AutoMovieKinematicsMassMovement.IContact {
  return {
    at: {
      relation, normal: { x: 0, y: 1, z: 0 }, friction: FRICTION, most: null, share: null, force: null, habit: null, pull: null,
      corners: [-1, 1].map((z) => ({ x, y, z: z * half })),
    },
    moves: null,
  };
}

/** The mass gets to its place, and its contacts give all that its way asks for. */
function stays({ half, mass }: typeof BODIES[number], masses: readonly IAutoMovieResolvedMass[]): void {
  near(at(masses, WHOLE), half / 2, 1e-3, "the place that is wanted");
  for (const { load, interval: { start, end } } of masses)
    for (let index = 0; index <= 16; ++index) {
      const second = start + (index * (end - start)) / 16;
      const [x, y] = evaluateStagedCurve(load!.force, second);
      assert.ok(Math.abs(x!) <= FRICTION * y!, `${x! / mass} m/s2 aside and ${y! / mass} up at ${second} of ${masses.length} phases`);
    }
}

/** Go ahead from rest over contacts that stay, in phases that end at some seconds. In the first one something may also rest above the mass. */
function move({ mass, height, half }: typeof BODIES[number], cuts: readonly number[], isHigh: boolean): readonly IAutoMovieResolvedMass[] {
  const ends = [...cuts, WHOLE + 0.4];
  return acceptStaged(AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -FALL, z: 0 }, holds: [], tolerance: 1e-3,
    groups: [{
      // It rests aside of its middle, so it has a way to go before it is wanted anywhere.
      bodies: Int32Array.of(0), end: null, start: { centre: { x: -half / 2, y: height, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      wishes: [{ statement: 0, second: WHOLE, rank: 100, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: half / 2 }] }],
      phases: ends.map((end, phase) => ({
        mass, applied: [], inner: null, phase, interval: { start: ends[phase - 1] ?? 0, end },
        contacts: isHigh && phase === 0 ? [...stands(half), bearing(2, 1.5 * half, 1.1 * height, half)] : stands(half),
      })),
    }],
  })).groups[0]!.masses;
}

const at = (masses: readonly IAutoMovieResolvedMass[], second: number): number =>
  evaluateStagedCurve(masses.find(({ interval }) => second <= interval.end)!.centre, second)[0]!;
