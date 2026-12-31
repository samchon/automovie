import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigMass,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStagedState,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { sameInput } from "../span-recalling/sameInput";
import { adoptState } from "./adoptState";
import { goingOn } from "./goingOn";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };
const NOTHING: IAutoMovieRigMass = { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } };

/** A clock whose hands follow its weight. */
const CLOCK: IAutoMovieRig = {
  type: "rig", id: "clock",
  links: ["case", "hour", "minute", "weight"].map((id) => ({ id, mass: id === "weight" ? { ...NOTHING, mass: 2 } : NOTHING, solids: [] })),
  joints: ["hour", "minute", "weight"].map((id, i) => ({
    id, parent: "case", child: id, frame: { position: { x: i, y: 1, z: 0 }, rotation: UPRIGHT },
    motion: { type: "axes" as const, axes: [{ id: "way", motion: id === "weight" ? "slide" as const : "turn" as const, direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
  })),
  couplings: ([["hour", 30], ["minute", 360]] as const).map(([id, turn]) => ({
    type: "sum" as const, id: `${id}#follows`, range: { least: 0, most: 0 },
    terms: [{ coordinate: { of: id }, factor: 1 }, { coordinate: { of: "weight" }, factor: -turn }],
  })),
};

function admit(...keep: readonly string[]): IAutoMovieResolvedRig {
  const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: CLOCK, keep });
  assert.ok(admitted.success);
  return admitted.value;
}

/** The state of a clock whose coordinates have the values and rates that are given by their names. */
function stateOf(rig: IAutoMovieResolvedRig): IAutoMovieStagedState {
  const known: Readonly<Record<string, readonly [value: number, rate: number]>> = { weight: [2.5, -0.1], hour: [75, -3], minute: [900, -36] };
  const [values, rates] = ([0, 1] as const).map((place) => Float64Array.from(rig.coordinates, ({ of }) => known[of]![place])) as [Float64Array, Float64Array];
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig, want: { velocities: true }, pose: {
      body: 0, root: { position: { x: 3, y: 0, z: 0 }, rotation: UPRIGHT }, values, rates,
      velocity: { linear: { x: 1, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
    },
  });
  assert.ok(swept.success);
  const { frames, velocities } = swept.value;
  const sample: IAutoMovieStagedSamplePresent = {
    type: "present", frames, velocities, values, rates, loose: [], looseSpeeds: null, cells: [],
  };
  return { bodies: [{ id: "clock", rig, sample, held: null }], relations: [] };
}

function near(state: IAutoMovieStagedState, expected: IAutoMovieStagedState): void {
  const [a, b] = [state, expected].map(({ bodies }) => bodies[0]!.sample);
  assert.ok(a?.type === "present" && b?.type === "present");
  for (const field of ["values", "rates", "frames", "velocities"] as const) {
    assert.equal(a[field]!.length, b[field]!.length);
    a[field]!.forEach((value, i) => assert.ok(Math.abs(value - b[field]![i]!) < 1e-9, `${field} ${i}: ${value} and ${b[field]![i]}`));
  }
}

describe("adoptState", (): void => {
  test("continuing a clock accepts reordered record fields and rejects changed rig data", () => {
    const prior = admit("hour");
    const state = stateOf(prior);
    const { rig, ...resolved } = prior;
    const { id, ...declaration } = rig;
    const reordered = { ...resolved, rig: { ...declaration, id } };
    assert.notDeepEqual(Object.keys(reordered.rig), Object.keys(rig));
    assert.equal(sameInput(prior, reordered), false);
    assert.deepEqual(goingOn({ clock: reordered }, state), { goesOn: ["clock"] });
    for (const changed of [
      { ...reordered, rig: { ...reordered.rig, id: "other" } },
      { ...reordered, rig: { ...reordered.rig, links: [...rig.links].reverse() } },
    ]) assert.deepEqual(goingOn({ clock: changed }, state), {});
    assert.deepEqual(goingOn({ clock: reordered }, state), { goesOn: ["clock"] });
  });

  for (const count of [16, 32]) {
    test(`names ${count} continuing bodies before reading poses and never remaps a partial pose`, () => {
      const before = stateOf(admit("hour"));
      const body = before.bodies[0]!;
      const sample = body.sample;
      assert.ok(sample.type === "present");
      const drawn = AutoMovieKinematicsRigAdmission.admit({
        rig: { ...CLOCK, links: CLOCK.links.map((link) => ({ ...link, drawn: 0.01 })) },
        keep: ["minute"],
      });
      assert.ok(drawn.success);
      const rig = drawn.value;
      let reads = 0;
      const bodies = Array.from({ length: count }, (_, index) => ({
        ...body,
        id: "clock" + index,
        sample: { ...sample, get values() { ++reads; return sample.values; } },
      }));
      const rigs = Object.fromEntries(bodies.map(({ id }) => [id, rig]));
      const state = { ...before, bodies };
      const partial = { ...state, bodies: bodies.map((one) => ({ ...one, partial: true as const })) };
      assert.deepEqual(goingOn(rigs, partial), {});
      const names = goingOn(rigs, state);
      const ignored = adoptState(partial, rigs);
      assert.equal(reads, 0, "reading eligibility and ignoring partial poses need no coordinates");
      assert.equal(ignored, partial);
      assert.deepEqual(names, { goesOn: bodies.map(({ id }) => id) });
      const adopted = adoptState(state, rigs)!;
      assert.deepEqual(goingOn(rigs, adopted), names);
      assert.equal(adoptState(adopted, rigs), adopted);
      for (const one of adopted.bodies) assert.equal(one.rig, rig);
      assert.ok(reads > 0 && reads <= 3 * count);
    });
  }

  test("a drawing measurement changes the digest but keeps the moving clock", () => {
    const measured = AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...CLOCK,
        links: CLOCK.links.map((link) => link.id === "case" ? { ...link, drawn: 0.01 } : link),
      },
      keep: ["minute"],
    });
    assert.ok(measured.success);
    const plain = admit("hour");
    assert.notEqual(plain.whole!.digest, measured.value.whole!.digest);
    for (const [before, after] of [[plain, measured.value], [measured.value, plain]] as const) {
      const adopted = adoptState(stateOf(before), { clock: after })!;
      assert.equal(adopted.bodies[0]!.rig, after);
      near(adopted, stateOf(after));
    }
    const changed = AutoMovieKinematicsRigAdmission.admit({
      rig: { ...CLOCK, links: CLOCK.links.map((link) =>
        link.id === "weight" ? { ...link, mass: { ...NOTHING, mass: 3 } } : link) },
    });
    assert.ok(changed.success);
    const before = stateOf(measured.value);
    assert.equal(adoptState(before, { clock: changed.value }), before);
  });

  test("goes on where the two stagings name other links of one body", (): void => {
    const [none, hour, both] = [admit(), admit("hour"), admit("hour", "minute")];
    assert.deepEqual([none, hour, both].map(({ links }) => links.length), [2, 3, 4]);
    for (const [before, after] of [[none, hour], [none, both], [hour, both], [both, none], [hour, none]] as const) {
      const adopted = adoptState(stateOf(before), { clock: after })!;
      assert.equal(adopted.bodies[0]!.rig, after);
      near(adopted, stateOf(after));
    }
  });

  test("goes on from a motion that has the links again that were left out", (): void => {
    const [none, hour, both] = [admit(), admit("hour"), admit("hour", "minute")];
    for (const before of [none, hour])
      for (const after of [none, hour, both]) {
        const { rig } = AutoMovieGeometryRigPoseOperations.prepareWholeRig(before);
        assert.equal(rig.links.length, 4);
        const adopted = adoptState(stateOf(rig), { clock: after })!;
        assert.equal(adopted.bodies[0]!.rig, after);
        near(adopted, stateOf(after));
      }
  });

  test("leaves a state alone that needs no other numbers or belongs to another body", (): void => {
    const state = stateOf(admit());
    const other = AutoMovieKinematicsRigAdmission.admit({ rig: { ...CLOCK, couplings: [] }, keep: [] });
    assert.equal(adoptState(state, { clock: admit() }), state);
    assert.equal(adoptState(state, { clock: other.value }), state);
    assert.equal(adoptState(state, {}), state);
    assert.equal(adoptState(null, { clock: admit() }), null);
  });
});
