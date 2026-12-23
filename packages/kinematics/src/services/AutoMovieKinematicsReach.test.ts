import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsReach } from "./AutoMovieKinematicsReach";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";

describe("What a chain can never reach", (): void => {
  const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const bound = (declared: IAutoMovieRig, from: string, to: string): AutoMovieKinematicsReach.IReach => {
    const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: declared }));
    const frame = (id: string): IAutoMovieResolvedRig.IFixed => ({ link: rig.links.findIndex((one) => one.id === id), transform: origin });
    return acceptStaged(AutoMovieKinematicsReach.bound({
      rig, from: frame(from), to: frame(to), free: null, values: Float64Array.from(rig.coordinates, (one) => one.rest),
    }));
  };

  test("a chain is never longer than its links", (): void => {
    const { most, least } = bound(EXCAVATOR_RIG, "boom", "bucket");
    assert.ok(most >= 5 && most <= 7.6 + 1e-9);
    assert.ok(least >= 5 - 2.6 - 1e-9);
  });

  test("one hinge follows the law of cosines within its range", (): void => {
    const { most } = bound(TWO_LEGGED_RIG, "left-thigh", "left-foot");
    assert.ok(most >= 0.84 - 1e-9 && most <= 0.84 + 1e-6);
  });
});
