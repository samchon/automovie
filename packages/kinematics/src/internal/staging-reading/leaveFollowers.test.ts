import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigMass,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { checkRigNumbers } from "../staged-motion/checkRigNumbers";
import { acceptStaged } from "../test/acceptStaged";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };
const NOTHING: IAutoMovieRigMass = { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } };
const HEAVY: IAutoMovieRigMass = { ...NOTHING, mass: 3, moments: { x: 1, y: 1, z: 1 } };

/** A crane whose drum winds a hook up, which turns a tag, before an arm in the order of the rig. */
const CRANE: IAutoMovieRig = {
  type: "rig", id: "crane",
  links: [
    { id: "mast", mass: HEAVY, solids: [] }, { id: "hook", mass: NOTHING, solids: [] }, { id: "tag", mass: NOTHING, solids: [] },
    { id: "drum", mass: HEAVY, solids: [] }, { id: "arm", mass: HEAVY, solids: [] },
  ],
  joints: [
    { id: "lift", parent: "mast", child: "hook", frame: { position: { x: 1, y: 0, z: 0 }, rotation: UPRIGHT },
      motion: { type: "axes", axes: [{ id: "up", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] } },
    { id: "spin", parent: "hook", child: "tag", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: UPRIGHT },
      motion: { type: "axes", axes: [{ id: "round", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] } },
    { id: "wind", parent: "mast", child: "drum", frame: { position: { x: 0, y: 2, z: 0 }, rotation: UPRIGHT },
      motion: { type: "axes", axes: [{ id: "round", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] } },
    { id: "reach", parent: "mast", child: "arm", frame: { position: { x: 0, y: 3, z: 0 }, rotation: UPRIGHT },
      motion: { type: "axes", axes: [{ id: "out", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
  ],
  couplings: [
    { type: "sum", id: "turned", terms: [{ coordinate: { of: "spin" }, factor: 1 }, { coordinate: { of: "lift" }, factor: -400 }], range: { least: 0, most: 0 } },
    { type: "table", id: "wound", leader: { of: "wind" }, follower: { of: "lift" }, rows: [{ leader: 0, follower: 0 }, { leader: 360, follower: 0.5 }], repeats: true },
  ],
};

const admit = (rig: IAutoMovieRig, keep?: readonly string[]): IAutoMovieResolvedRig =>
  acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig, ...(keep && { keep }) }));

describe("A rig without the links that only follow", (): void => {
  test("publishing a control alone does not ask for the joint to move independently", () => {
    const named = { ...CRANE, controls: { label: { target: "spin" } } };
    assert.deepEqual(admit(named, []).links, admit(CRANE, []).links);
    assert.deepEqual(admit(named, ["spin"]).links, admit(CRANE, ["spin"]).links);
  });

  test("has what moves by itself, and the whole rig beside it in the same numbers", (): void => {
    const full: IAutoMovieResolvedRig = admit(CRANE);
    const cut: IAutoMovieResolvedRig = admit(CRANE, []);
    assert.equal(full.whole, undefined);
    assert.deepEqual(cut.links.map(({ id }) => id), ["mast", "drum", "arm"]);
    assert.deepEqual(cut.coordinates.map(({ of }) => of), ["wind", "reach"]);
    assert.deepEqual([cut.couplings.length, cut.mass], [0, full.mass]);
    assert.deepEqual(cut.whole!.links.map(({ id }) => id), ["mast", "drum", "arm", "hook", "tag"]);
    assert.deepEqual(cut.whole!.first, { link: 3, coordinate: 2, coupling: 0 });
    assert.equal(cut.whole!.digest, full.digest);
    assert.notEqual(cut.digest, full.digest);
  });

  test("keeps what a staging names, with its leaders", (): void => {
    assert.deepEqual(admit(CRANE, ["hook"]).links.map(({ id }) => id), ["mast", "hook", "drum", "arm"]);
    assert.equal(admit(CRANE, ["spin"]).whole, undefined);
    assert.notEqual(admit(CRANE, ["hook"]).digest, admit(CRANE, []).digest);
    assert.equal(admit(CRANE, ["hook"]).whole!.digest, admit(CRANE, []).whole!.digest);
  });

  test("places every link where the rig with all of them has it, at the same speed", (): void => {
    const full: IAutoMovieResolvedRig = admit(CRANE);
    const cut: IAutoMovieResolvedRig = admit(CRANE, []);
    const whole = AutoMovieGeometryRigPoseOperations.prepareWholeRig(cut);
    const root = { position: { x: 4, y: 0, z: -1 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } };
    const velocity = { linear: { x: 0.3, y: 0, z: 0 }, angular: { x: 0, y: 20, z: 0 } };
    const sweep = (rig: IAutoMovieResolvedRig, values: Float64Array, rates: Float64Array) =>
      acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, want: { velocities: true }, pose: { body: 0, root, values, velocity, rates } }));
    // Behind a whole turn the hook hangs higher than before it.
    for (const wound of [0, 90, 370, -800]) {
      const values: Float64Array = Float64Array.of(wound, 30);
      const rates: Float64Array = Float64Array.of(-72, 5);
      const all: Float64Array = whole.values(values);
      const lift: number = wound / 720;
      [wound, 30, lift, 400 * lift].forEach((value, i) => assert.ok(Math.abs(all[i]! - value) < 1e-9, `${i}: ${all[i]}`));
      const speeds: Float64Array = whole.rates(all, rates);
      const { coordinates, links } = AutoMovieGeometryRigPoseOperations.matchRigs(whole.rig, full);
      const expected = sweep(
        full,
        AutoMovieGeometryRigPoseOperations.pickRows(all, coordinates, 1),
        AutoMovieGeometryRigPoseOperations.pickRows(speeds, coordinates, 1),
      );
      const read = whole.read({ values, frames: sweep(cut, values, rates).frames });
      const near = (a: Float64Array, b: Float64Array): void =>
        a.forEach((value, i) => assert.ok(Math.abs(value - b[i]!) < 1e-9, `${i}: ${value} and ${b[i]}`));
      near(AutoMovieGeometryRigPoseOperations.pickRows(read.frames, links, 7), expected.frames);
      near(AutoMovieGeometryRigPoseOperations.pickRows(sweep(whole.rig, all, speeds).velocities!, links, 6), expected.velocities!);
      assert.equal(whole.read(read), read);
    }
  });

  test("has another digest with all its links again, and is then made whole no second time", (): void => {
    const cut: IAutoMovieResolvedRig = admit(CRANE, []);
    const { rig } = AutoMovieGeometryRigPoseOperations.prepareWholeRig(cut);
    assert.equal(new Set([cut.digest, rig.digest, admit(CRANE).digest]).size, 3);
    assert.equal(rig.whole!.digest, cut.whole!.digest);
    assert.equal(AutoMovieGeometryRigPoseOperations.prepareWholeRig(rig).rig, rig);
  });

  test("passes the test of its numbers in both forms, and a wrong number is told in both", (): void => {
    const cut: IAutoMovieResolvedRig = admit(CRANE, []);
    const { rig } = AutoMovieGeometryRigPoseOperations.prepareWholeRig(cut);
    const faults = (one: IAutoMovieResolvedRig): readonly string[] => {
      const told: string[] = [];
      checkRigNumbers(one, [], (segments) => told.push(segments.join(".")));
      return told;
    };
    const broken = (one: Pick<IAutoMovieResolvedRig, "links">) =>
      one.links.map((link, index) => (index === 4 ? { ...link, last: 9 } : link));
    assert.deepEqual([faults(cut), faults(rig)], [[], []]);
    assert.deepEqual(faults({ ...rig, links: broken(rig) }), ["links.4.last"]);
    assert.deepEqual(faults({ ...cut, whole: { ...cut.whole!, links: broken(cut.whole!) } }), ["whole.links.4.last"]);
  });
});
