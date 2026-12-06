import type { AutoMovieArchetypeEquineJointLimits } from "../../animals/AutoMovieArchetypeEquineJointLimits";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readEquineJointLimits } from "./readEquineJointLimits";

describe("readEquineJointLimits", (): void => {
  test("names each distal bone's proximal joint on either side", (): void => {
    assert.equal(readEquineJointLimits("leftForeRadius").joint, "foreElbow");
    assert.equal(readEquineJointLimits("rightForeCannon").joint, "foreCarpus");
    assert.equal(readEquineJointLimits("leftForePastern").joint, "foreFetlock");
    assert.equal(readEquineJointLimits("rightHindTibia").joint, "hindStifle");
    assert.equal(readEquineJointLimits("leftHindCannon").joint, "hindTarsus");
    assert.equal(readEquineJointLimits("rightHindPastern").joint, "hindFetlock");
  });

  test("leaves shoulder, hip and axial joints unknown", (): void => {
    for (const bone of ["trunk", "neck", "head", "tail", "hindquarters", "leftForeScapula", "rightForeHumerus", "leftHindFemur"] as const)
      assert.deepEqual(readEquineJointLimits(bone), { joint: null, observations: null, limits: null });
  });

  test("reports the Table 3 carpus and the goniometric carpus, with no runtime limit", (): void => {
    const reference: AutoMovieArchetypeEquineJointLimits.IReference = readEquineJointLimits("leftForeCannon");
    assert.equal(reference.limits, null);
    assert.deepEqual(
      reference.observations?.map((row: AutoMovieArchetypeEquineJointLimits.IObservation) => [row.study.doi, row.n, row.flexion, row.extension, row.reportedRom]),
      [
        ["10.3389/fvets.2021.752375", 9, [30.6, 4.9], [184.1, 3.1], [153.5, 4.3]],
        ["10.3415/VCOT-15-11-0182", 17, [31, 4], [183, 3], null],
      ],
    );
  });

  test("hands each read its own copies, the same population on both sides", (): void => {
    const left: AutoMovieArchetypeEquineJointLimits.IReference = readEquineJointLimits("leftHindTibia");
    const right: AutoMovieArchetypeEquineJointLimits.IReference = readEquineJointLimits("rightHindTibia");
    assert.deepEqual(left, right);
    const a: AutoMovieArchetypeEquineJointLimits.IObservation | undefined = left.observations?.[0];
    const b: AutoMovieArchetypeEquineJointLimits.IObservation | undefined = right.observations?.[0];
    assert.ok(a !== undefined && b !== undefined);
    assert.notEqual(a, b);
    assert.notEqual(a.study, b.study);
    assert.notEqual(a.flexion, b.flexion);
    assert.notEqual(a.reportedRom, b.reportedRom);
  });
});
