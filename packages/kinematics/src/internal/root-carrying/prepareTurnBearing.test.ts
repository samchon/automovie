import type { IAutoMovieResolvedMass, IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { IMassGroup } from "../mass-leading/IMassGroup";
import { massDuring } from "../mass-leading/massDuring";
import { prepareMassReaders } from "../mass-leading/prepareMassReaders";
import type { IMovingContact } from "../mass-movement/IMovingContact";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { prepareTurnBearing } from "./prepareTurnBearing";

const LEAVE: number = 0.5;
const WEAK: number = 0.35;
const FRICTION: number = 0.8;

// A box of 20 kg with 0.12 kg m2 about the vertical, and one of the size of a crane.
test.each([
  { name: "a slender body", half: { x: 0.095, y: 0.5, z: 0.095 }, mass: 20, side: 0.15, push: 180 },
  { name: "a large machine", half: { x: 1.5, y: 1, z: 1 }, mass: 8000, side: 1.2, push: 72000 },
])("the friction under $name turns it no faster than its push allows", ({ half, mass, side, push }): void => {
  const inertia: number = (mass / 3) * (half.x ** 2 + half.z ** 2);
  withTimed({
    ...TRIAL_SETTING, id: "turns", end: atMoment("end"),
    bodies: [placeBody("box", createBlockRig({ id: "box", half, mass, sites: [] }), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: half.y, z: 0 } } })],
    statements: [momentAt("begin", 0), momentAt("end", LEAVE)],
  }, (timed) => {
    const life = { start: 0, end: LEAVE };
    const pieces: readonly IAutoMovieResolvedPieces[] = [{
      body: 0, interval: life, holder: -1, place: standCurve("place", [0, half.y, 0], life), attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [], still: new Float64Array(0),
    }];
    /** The push is weak at first. */
    const force: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, WEAK, LEAVE),
      coefficients: Float64Array.from([push / 4, push].flatMap((up) => [0, 0, 0, 0, up, 0, 0, 0, 0, 0, 0, 0])),
    };
    const record: IAutoMovieResolvedMass = {
      bodies: Int32Array.of(0), phase: 0, interval: life, mass, centre: standCurve("place", [0, half.y, 0], life),
      load: { force, moment: standCurve("place", [0, 0, 0], life) },
    };
    const phaseOf = (friction: number, moves: IAutoMovieResolvedPieces | null = null): IMassGroup.IPhase => ({
      phase: 0, interval: life, bodies: [0], burdens: [],
      contacts: [{
        moves,
        at: {
          relation: 0, normal: { x: 0, y: 1, z: 0 }, friction, most: null, share: null, force: null, habit: null, pull: 0,
          corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ x: side * x!, y: 0, z: side * z! })),
        },
      }],
    });
    const massOf = prepareMassReaders(timed, pieces);
    const seen: string[] = [];
    const bears = prepareTurnBearing(timed, 0, massDuring([record], 0), (bodies) => {
      const read = massOf(bodies);
      return (second, from) => {
        seen.push(`${second} ${from}`);
        return read(second, from);
      };
    });
    // The corners lie apart by 2 side sqrt(2), and none give more than that over sqrt(3) for each newton of friction.
    const most: number = ((FRICTION * push * 2 * side * Math.SQRT2) / Math.sqrt(3) / inertia) * (180 / Math.PI);
    const turns = (second: number, change: number, phase: IMassGroup.IPhase = phaseOf(FRICTION)): boolean =>
      bears(phase, second, { edge: LEAVE, sign: -1 }, { x: 0, y: change, z: 0 });
    for (const sign of [-1, 1]) {
      assert.deepEqual([turns(0.4, 0.99 * sign * most), turns(0.4, 1.01 * sign * most)], [true, false]);
      assert.deepEqual([turns(0.2, 0.24 * sign * most), turns(0.2, 0.26 * sign * most)], [true, false]);
    }
    assert.deepEqual(seen, ["0.5 left"]);
    for (const second of [0.4, 0.45])
      assert.ok(bears(phaseOf(FRICTION), second, { edge: LEAVE, sign: 1 }, { x: 0, y: most / 2, z: 0 }));
    assert.deepEqual(seen, ["0.5 left", "0.5 right"]);
    // The base stays fixed. Across a cut the square can rest on one corner,
    // so even a turn that used little of the earlier friction is impossible.
    const phase = phaseOf(FRICTION);
    const contact = phase.contacts[0]!;
    const down = { ...TRIAL_ORIGIN, rotation: { x: 1, y: 0, z: 0, w: 0 } };
    const turn = 0.04;
    const level = [0, 0, 0, 1];
    const tilted = [turn, 0, turn, Math.sqrt(1 - 2 * turn * turn)];
    const pad: IMovingContact = {
      ...contact,
      patches: {
        pinned: true, tolerance: TRIAL_SETTING.tolerance.distance,
        sites: [
          { at: TRIAL_ORIGIN, solid: null, site: null },
          { at: down, solid: null, site: {
            id: "pad", on: { type: "link", id: "box", frame: down },
            surface: { type: "patch", outline: contact.at.corners.map(({ x, z }) => ({ x, z })) },
          } },
        ],
        motions: [null, {
          ...pieces[0]!, place: null,
          attitude: {
            kind: "attitude", width: 4, times: Float64Array.of(0, 0.4, 0.45, LEAVE),
            coefficients: Float64Array.from([level, tilted, level].flatMap(
              (q) => q.flatMap((value) => [value, 0, 0, 0]),
            )),
          },
        }],
      },
    };
    const pinned: IMassGroup.IPhase = { ...phase, contacts: [pad] };
    const face = pad.patches!.sites[1];
    const clear: IMovingContact = {
      ...contact,
      at: { ...contact.at, relation: 1 },
      patches: {
        ...pad.patches!,
        sites: [
          { ...face, at: TRIAL_ORIGIN },
          { ...face, at: { ...down, position: { x: 3 * side, y: 0, z: 0 } } },
        ],
        motions: [null, null],
        separatedAtAnchor: true,
      },
    };
    for (const y of [-most / 4, most / 4]) {
      const after = (second: number) => bears(pinned, second, { edge: 0, sign: 1 }, { x: 0, y, z: 0 });
      assert.equal(turns(0.4, y, pinned), true);
      assert.equal(after(0.4), false);
      assert.equal(turns(0.45, y, pinned), false);
      assert.equal(after(0.45), true);
      assert.equal(turns(0.45, y, { ...phase, contacts: [clear, pad] }), false);
      assert.equal(turns(0.45, y, { ...phase, contacts: [clear] }), true);
    }
    // What nobody knows refuses nothing.
    assert.ok(turns(0.4, 2 * most, phaseOf(FRICTION, pieces[0]!)));
    const unknown = prepareTurnBearing(timed, 0, massDuring([{ ...record, load: null }], 0), prepareMassReaders(timed, pieces));
    assert.ok(unknown(phaseOf(FRICTION), 0.4, { edge: LEAVE, sign: -1 }, { x: 0, y: 2 * most, z: 0 }));

    // #8143: aligned massOf reuses swept masses via inertiaOfMasses (B sweeps instead of 2B),
    // zero extra sweeps on identical side hit, and separate sweep on opposite side.
    let sweeps = 0;
    const countedTimed = {
      ...timed,
      passes: {
        ...timed.passes,
        sweepTree: (asked: Parameters<typeof timed.passes.sweepTree>[0]) => {
          ++sweeps;
          return timed.passes.sweepTree(asked);
        },
      },
    };
    const countedBears = prepareTurnBearing(
      countedTimed,
      0,
      massDuring([record], 0),
      prepareMassReaders(countedTimed, pieces),
    );
    assert.equal(countedBears(phaseOf(FRICTION), 0.4, { edge: LEAVE, sign: -1 }, { x: 0, y: 0.5 * most, z: 0 }), true);
    assert.equal(sweeps, 1, "first bearing query must perform B=1 sweep instead of 2B=2");
    assert.equal(countedBears(phaseOf(FRICTION), 0.2, { edge: LEAVE, sign: -1 }, { x: 0, y: 0.5 * most, z: 0 }), false);
    assert.equal(sweeps, 1, "identical side hit must perform zero additional sweeps");
    assert.equal(countedBears(phaseOf(FRICTION), 0.4, { edge: LEAVE, sign: 1 }, { x: 0, y: 0.5 * most, z: 0 }), true);
    assert.equal(sweeps, 2, "opposite side across release reads separately with 1 sweep");
  });
});
