import {
  AutoMovieEnginePhysicalGeometry,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  IAutoMovieLinearizePhysicalTargetRows,
  IAutoMoviePhysicalContactSupportRows,
  IAutoMoviePhysicalProfile,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { PhysicalFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalFixtures";
import { PhysicalTolerance } from "../../../../tooling/test-runner/src/support/engine/PhysicalTolerance";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A real spherical patch preserves the original XYZ endpoint and its actual
 * plane witnesses.
 *
 * Scenarios:
 *
 * 1. A touching primitive has zero endpoint and plane errors; lowering it retains
 *    the original unmet XYZ goal alongside witness and complete-patch
 *    penetration rows.
 * 2. Raising the patch keeps its planted witness equality even when nonpenetration
 *    is satisfied, while a patch without witnesses retains its complete-surface
 *    plane equality.
 * 3. Invalid endpoint or patch declarations refuse without mutating the borrowed
 *    profile, goals or poses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains separate XYZ, witness and whole-patch plane residuals, including nonpenetrating but unplanted geometry and invalid declarations.
 * @evidence contracts/development/testing.md#behavioral-verification Builds rows for touching, lowered and raised spherical patches with and without witnesses, then tries malformed endpoint and patch inputs.
 * @evidence contracts/development/testing.md#independent-expectations Original geometry gives zero at contact and a decimetre mismatch when lowered. A raised patch still owes the planted equality, and witness-free contact retains a surface equality.
 */
export async function test_engine_physics_physical_contact_support_rows(): Promise<void> {
  const profile: IAutoMoviePhysicalProfile = PhysicalFixtures.sphere(0.1);
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMovieEnginePhysicalGeometry.prepare();
  const targets: Record<string, IAutoMovieRigidTransform> = {
    root: structuredClone(profile.segments[0]!.neutral),
  };
  const support: IAutoMoviePhysicalContactSupportRows.ISupport = {
    bone: "root",
    localPoint: { x: 0, y: -0.1, z: 0 },
    point: { x: 0, y: 0.9, z: 0 },
    patch: {
      contacts: ["root"],
      floorPoints: [{ bone: "root", localPoint: { x: 0, y: -0.1, z: 0 } }],
      floor: 0.9,
    },
  };
  const before: string = JSON.stringify({ profile, support, targets });
  const rowsOf = AutoMovieEnginePhysics.preparePhysicalContactSupportRows({
    profile,
    body: "primitive",
    geometry,
    floor: -10,
  });
  const measure = rowsOf([support])[1]!.measure;
  const initial: number[] = measure(targets);
  TestValidator.predicate(
    "touching endpoint and explicit patch have zero residuals",
    initial.length === 5 &&
      initial.every((value: number): boolean => nclose(value, 0, 0)),
  );
  const lowered: Record<string, IAutoMovieRigidTransform> =
    structuredClone(targets);
  lowered.root!.position.y -= 0.1;
  const measured: number[] = measure(lowered);
  assert.equal(
    measured.length,
    5,
    "XYZ plus the actual witness and complete-patch lower bound",
  );
  for (const index of [1, 3, 4])
    TestValidator.predicate(
      "original endpoint and each plane row retain the missing decimetre " +
        index,
      nclose(measured[index]!, -0.1, PhysicalTolerance.ROUNDING),
    );
  const raised: Record<string, IAutoMovieRigidTransform> =
    structuredClone(targets);
  raised.root!.position.y += 0.1;
  const floating: number[] = measure(raised);
  TestValidator.predicate(
    "floating original endpoint and planted witness retain their errors",
    nclose(floating[1]!, 0.1, PhysicalTolerance.ROUNDING) &&
      nclose(floating[3]!, 0.1, PhysicalTolerance.ROUNDING),
  );
  TestValidator.predicate(
    "nonpenetration cannot substitute for the planted witness equality",
    nclose(floating[4]!, 0, 0),
  );
  const complete: IAutoMoviePhysicalContactSupportRows.ISupport = {
    ...support,
    patch: { contacts: ["root"], floor: 0.9 },
  };
  const withoutWitness: number[] = rowsOf([complete])[1]!.measure(raised);
  assert.equal(withoutWitness.length, 4);
  TestValidator.predicate(
    "a witness-free patch retains complete-surface plane equality",
    nclose(withoutWitness[3]!, 0.1, PhysicalTolerance.ROUNDING),
  );
  assert.equal(JSON.stringify({ profile, support, targets }), before);
  for (const invalid of [
    { ...support, bone: "missing" },
    { ...support, patch: { contacts: ["missing"], floor: 0.9 } },
    {
      ...support,
      patch: {
        contacts: ["root"],
        floorPoints: [{ bone: "missing", localPoint: { x: 0, y: 0, z: 0 } }],
        floor: 0.9,
      },
    },
  ]) {
    const borrowed: string = JSON.stringify({ profile, invalid, targets });
    assert.throws(
      (): IAutoMovieLinearizePhysicalTargetRows.IRows[] => rowsOf([invalid]),
      /support patch/,
    );
    assert.equal(JSON.stringify({ profile, invalid, targets }), borrowed);
  }
}
