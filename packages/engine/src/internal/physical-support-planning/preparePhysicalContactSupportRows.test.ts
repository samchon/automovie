import type {
  IAutoMoviePhysicalContactSupportRows,
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { PhysicalFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { createNativePhysicalGeometryQueries } from "../physical-geometry/createNativePhysicalGeometryQueries";
import { preparePhysicalContactSupportRows } from "./preparePhysicalContactSupportRows";

/** A 0.1 m sphere at y = 1 whose lowest point touches the plane y = 0.9. */
const SUPPORT: IAutoMoviePhysicalContactSupportRows.ISupport = {
  bone: "root",
  localPoint: { x: 0, y: -0.1, z: 0 },
  point: { x: 0, y: 0.9, z: 0 },
  patch: {
    contacts: ["root"],
    floorPoints: [{ bone: "root", localPoint: { x: 0, y: -0.1, z: 0 } }],
    floor: 0.9,
  },
};

describe("preparePhysicalContactSupportRows", () => {
  it("measures zero on a touching endpoint and keeps the unmet decimetre when lowered", () => {
    const { rowsOf, targets } = setup();
    const measure = rowsOf([SUPPORT])[1]!.measure;
    assert.deepEqual(measure(targets), [0, 0, 0, 0, 0]);
    // Rows: endpoint XYZ, the planted witness and the complete-patch bound.
    const measured = measure(moved(targets, -0.1));
    assert.equal(measured.length, 5);
    for (const index of [1, 3, 4]) close(measured[index]!, -0.1);
  });

  it("keeps the planted witness equality when nonpenetration is satisfied", () => {
    const { rowsOf, targets } = setup();
    const floating = rowsOf([SUPPORT])[1]!.measure(moved(targets, 0.1));
    close(floating[1]!, 0.1);
    close(floating[3]!, 0.1);
    assert.equal(floating[4], 0);
    // Without witnesses the complete surface keeps its plane equality.
    const complete = { ...SUPPORT, patch: { contacts: ["root"], floor: 0.9 } };
    const withoutWitness = rowsOf([complete])[1]!.measure(moved(targets, 0.1));
    assert.equal(withoutWitness.length, 4);
    close(withoutWitness[3]!, 0.1);
  });

  it("refuses a missing endpoint or patch bone without mutating its inputs", () => {
    const { profile, rowsOf, targets } = setup();
    for (const invalid of [
      { ...SUPPORT, bone: "missing" },
      { ...SUPPORT, patch: { contacts: ["missing"], floor: 0.9 } },
      {
        ...SUPPORT,
        patch: { contacts: ["root"], floorPoints: [{ bone: "missing", localPoint: { x: 0, y: 0, z: 0 } }], floor: 0.9 },
      },
    ]) {
      const before = structuredClone({ profile, invalid, targets });
      assert.throws(() => rowsOf([invalid]), /support patch/);
      assert.deepEqual({ profile, invalid, targets }, before);
    }
  });
});

function setup() {
  const profile: IAutoMoviePhysicalProfile = PhysicalFixtures.sphere(0.1);
  const geometry = createNativePhysicalGeometryQueries();
  const targets: Record<string, IAutoMovieRigidTransform> = { root: structuredClone(profile.segments[0]!.neutral) };
  const rowsOf = preparePhysicalContactSupportRows({ profile, body: "primitive", geometry, floor: -10 });
  return { profile, rowsOf, targets };
}

function moved(targets: Record<string, IAutoMovieRigidTransform>, dy: number): Record<string, IAutoMovieRigidTransform> {
  const output = structuredClone(targets);
  output.root!.position.y += dy;
  return output;
}

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}
