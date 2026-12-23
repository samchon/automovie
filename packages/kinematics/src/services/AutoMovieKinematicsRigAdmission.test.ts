import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";

describe("Admission of a rig", (): void => {
  const expected: readonly (readonly [rig: IAutoMovieRig, coordinates: number, mass: number])[] = [
    [TWO_LEGGED_RIG, 18, 72],
    [FOUR_LEGGED_RIG, 16, 480],
    [EXCAVATOR_RIG, 4, 17700],
  ];

  test("unlike rigs keep every link, coordinate and kilogram", (): void => {
    for (const [rig, coordinates, mass] of expected) {
      const admitted: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
      assert.deepEqual(admitted.links.map((link) => link.id).sort(), rig.links.map((link) => link.id).sort());
      assert.equal(admitted.coordinates.length, coordinates);
      assert.ok(Math.abs((admitted.mass ?? 0) - mass) < 1e-9);
    }
  });

  test("a parent stands before its children, however the lists are ordered", (): void => {
    for (const [rig] of expected) {
      const turned: IAutoMovieRig = { ...rig, links: [...rig.links].reverse(), joints: [...(rig.joints ?? [])].reverse() };
      const { links } = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: turned }));
      assert.equal(links.filter((link) => link.parent < 0).length, 1);
      links.forEach((link, index) => assert.ok(link.parent < index));
    }
  });

  test("the place in a file does not change the digest, a length does", (): void => {
    const digest = (rig: IAutoMovieRig): string => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })).digest;
    const moved: IAutoMovieRig = { ...EXCAVATOR_RIG, location: { file: "other.ts", line: 90, column: 3 } };
    const [first, ...others] = EXCAVATOR_RIG.joints ?? [];
    assert.ok(first);
    const longer: IAutoMovieRig = {
      ...EXCAVATOR_RIG,
      joints: [{ ...first, frame: { ...first.frame, position: { x: 0, y: 0.81, z: 0 } } }, ...others],
    };
    assert.equal(digest(moved), digest(EXCAVATOR_RIG));
    assert.notEqual(digest(longer), digest(EXCAVATOR_RIG));
  });

  test("a link without a stated mass leaves the whole mass unknown", (): void => {
    assert.equal(acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: GROUND_RIG })).mass, null);
  });

  test("two broken rules are both named", (): void => {
    const joints: readonly IAutoMovieRigJoint[] = (TWO_LEGGED_RIG.joints ?? []).map((joint) =>
      joint.id === "forearm" ? { ...joint, parent: "nothing" } : joint);
    const errors = refuseStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: { ...TWO_LEGGED_RIG, joints, carriers: [{ link: "pelvis", ends: ["no-end"] }] },
    }));
    assert.ok(errors.some((error) => error.reason.includes("nothing")));
    assert.ok(errors.some((error) => error.reason.includes("no-end")));
  });

  test("an inertia that no matter can have is refused", (): void => {
    const [slab] = GROUND_RIG.links;
    assert.ok(slab);
    const errors = refuseStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...GROUND_RIG,
        links: [{
          ...slab,
          mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1, y: 1, z: 3 }, products: { x: 0, y: 0, z: 0 } },
        }],
      },
    }));
    assert.equal(errors.length, 1);
  });
});
