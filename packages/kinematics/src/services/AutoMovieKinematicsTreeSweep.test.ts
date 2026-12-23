import type { IAutoMovieResolvedPose, IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("One pass over a body", (): void => {
  const pose = (rig: IAutoMovieResolvedRig, change: (value: number, index: number) => number = (value) => value): IAutoMovieResolvedPose.IBody => ({
    body: 0, root: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    values: Float64Array.from(rig.coordinates, (one, index) => change(one.rest, index)), velocity: null, rates: null,
  });
  const rigs = (): readonly IAutoMovieResolvedRig[] => [TWO_LEGGED_RIG, FOUR_LEGGED_RIG, EXCAVATOR_RIG]
    .map((rig) => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })));

  test("links stand where the joints put them", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: EXCAVATOR_RIG }));
    const boom: number = rig.coordinates.findIndex((one) => one.of === "boom");
    const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig, (value, index) => (index === boom ? -90 : value)), want: {} }));
    const stick: number = 7 * rig.links.findIndex((link) => link.id === "stick");
    const expected: readonly number[] = [1, 2 + 0.8 + 0.8 + 5, 3 + 0.9];
    expected.forEach((value, axis) => assert.ok(Math.abs((frames[stick + axis] ?? 0) - value) < 1e-9));
  });

  test("a derivative agrees with the difference of two frames", (): void => {
    for (const rig of rigs()) {
      const last: number = rig.links.length - 1;
      const base = pose(rig, (value, index) => value + 3 + index);
      const { derivatives } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: base, want: { derivatives: Int32Array.of(last) } }));
      const width: number = 6 + rig.coordinates.length;
      rig.coordinates.forEach((_, index) => {
        const at = (by: number): Float64Array => acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
          rig, want: {}, pose: { ...base, values: base.values.map((value, other) => (other === index ? value + by : value)) },
        })).frames;
        const [before, after] = [at(-1e-3), at(1e-3)];
        for (let axis = 0; axis < 3; axis += 1) {
          const slope: number = ((after[7 * last + axis] ?? 0) - (before[7 * last + axis] ?? 0)) / 2e-3;
          assert.ok(Math.abs((derivatives?.[0]?.[axis * width + 6 + index] ?? Number.NaN) - slope) < 1e-6);
        }
      });
    }
  });

  test("the centre of mass is the mean of the links", (): void => {
    for (const rig of rigs()) {
      const { frames, mass } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: { mass: true } }));
      const height: number = rig.links.reduce((sum, link, index) => {
        const own = rig.rig.links.find((one) => one.id === link.id)?.mass;
        return sum + (own?.mass ?? 0) * ((frames[7 * index + 1] ?? 0) + (own?.centre.y ?? 0));
      }, 0);
      assert.ok(Math.abs((mass?.centre.y ?? 0) - height / (rig.mass ?? 1)) < 1e-9);
    }
  });

  test("a body that does not state a mass is asked for it only when it is weighed", (): void => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: GROUND_RIG }));
    acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: {} }));
    assert.equal(refuseStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: pose(rig), want: { mass: true } }))[0]?.kind, "missing");
  });
});
