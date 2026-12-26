import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";

type IContact = AutoMovieKinematicsMassMovement.IContact;
type ILead = AutoMovieKinematicsMassMovement.ILead;

const HEIGHT = 0.5;

/** Metres that the contact brings the mass ahead, and up. It sets off at a fifth of the second and arrives at its end. */
const [AHEAD, UP] = [0.03, 0.02];

/** The way that a trunk turning over a contact gives the mass: later than an even step from key to key. */
const way: IAutoMovieStagedCurve = {
  kind: "place", width: 3, times: Float64Array.of(0, 0.2, 1),
  coefficients: Float64Array.of(
    0, 0, 0, 0, HEIGHT, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, HEIGHT, 0, (3 * UP) / 0.64, (-2 * UP) / 0.512, 0, 0, (3 * AHEAD) / 0.64, (-2 * AHEAD) / 0.512,
  ),
};

const contact = (relation: number, x: number, y: number): IContact => ({
  at: {
    relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.8, most: null, share: null, force: null, habit: null, pull: null,
    corners: [-0.1, 0.1].flatMap((z) => [-0.05, 0.05].map((aside) => ({ x: x + aside, y, z }))),
  },
  moves: null,
});

/** Move 10 kg for a second, over a wish at its end that asks for the end of that way. */
const move = (contacts: readonly IContact[], leads: readonly ILead[]) => {
  const { masses } = acceptStaged(AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: 1e-3,
    groups: [{
      bodies: Int32Array.of(0), end: null,
      start: { centre: { x: 0, y: HEIGHT, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: [{ phase: 0, interval: { start: 0, end: 1 }, mass: 10, contacts, applied: [], inner: null, ...(leads.length ? { leads } : {}) }],
      wishes: [{
        second: 1, statement: 0, rank: 1000, weight: 1,
        along: [{ direction: { x: 0, y: 0, z: 1 }, place: AHEAD }, { direction: { x: 0, y: 1, z: 0 }, place: HEIGHT + UP }],
      }],
    }],
  })).groups[0]!;
  return (second: number): readonly number[] =>evaluateStagedCurve(masses.find(({ interval }) => second <= interval.end)!.centre, second);
};

/** The farthest that a mass gets from that way along some directions. */
const farthest = (read: (second: number) => readonly number[],held: readonly IAutoMovieVector3[]): number => Math.max(
  ...Array.from({ length: 65 }, (_, index) => {
    const [own, led]: readonly (readonly number[])[] =[read(index / 64), evaluateStagedCurve(way, index / 64)];
    return Math.max(...held.map(({ x, y, z }) => Math.abs(x * (own![0]! - led![0]!) + y * (own![1]! - led![1]!) + z * (own![2]! - led![2]!))));
  }),
);

test.each([
  ["over even ground", [contact(0, -0.1, 0), contact(1, 0.1, 0)]],
  ["over a step", [contact(0, -0.1, 0), contact(1, 0.1, 0.2)]],
] as const)("a mass keeps a contact at its root between two wishes, along all that this contact holds, %s", (_, contacts): void => {
  const [x, y, z] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }] as const;
  const aslant = { x: 0, y: 0.6, z: 0.8 };
  for (const [open, held] of [
    [[], [x, y, z]],
    [[y], [x, z]],
    [[z], [x, y]],
    [[aslant], [x, { x: 0, y: 0.8, z: -0.6 }]],
    [[x, y], [z]],
    [[x, z], [y]],
    [[x, aslant], [{ x: 0, y: 0.8, z: -0.6 }]],
  ] as const) {
    const report: string = JSON.stringify({ open });
    const led: number = farthest(move(contacts, [{ way, open }]), held);
    assert.ok(led <= 0.001, `${report} is left by ${led} m`);
  }
  // The same wish alone takes the mass off that way.
  assert.ok(farthest(move(contacts, []), [z]) > 0.001);
});
