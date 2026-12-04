import type { IAutoMovieAxisFrame } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

import { clinicalToRig } from "./clinicalToRig";
import { rigToClinical } from "./rigToClinical";

void test("converts signed degree offsets and retains inverse negative zero", () => {
  assert.equal(rigToClinical(30, -1, 10), -20);
  assert.equal(rigToClinical(0, -1, 10), 10);
  assert.equal(clinicalToRig(-20, 10, -1), 30);
  assert.equal(clinicalToRig(10, 10, -1), -0);
  assert.equal(clinicalToRig(13, -5, 1), 18);
});

void test("prepared degree readers preserve rest and read the current axis frame", () => {
  const frame: IAutoMovieAxisFrame = { sign: -1, neutral: 10 };
  const readClinical = AutoMovieEngineKinematics.prepareToClinicalAngle(frame);
  const readRig = AutoMovieEngineKinematics.prepareToRigAngle(frame);
  assert.equal(readClinical(null), null);
  assert.equal(readRig(null), null);
  assert.equal(readClinical(30), -20);
  assert.equal(readRig(-20), 30);

  frame.sign = 1;
  frame.neutral = -5;
  assert.equal(readClinical(30), 25);
  assert.equal(readRig(-20), -15);
});

void test("uses identity readers when no axis frame is supplied", () => {
  const readClinical = AutoMovieEngineKinematics.prepareToClinicalAngle(undefined);
  const readRig = AutoMovieEngineKinematics.prepareToRigAngle(undefined);
  assert.equal(readClinical(-0), -0);
  assert.equal(readRig(5), 5);
  assert.equal(readClinical(null), null);
  assert.equal(readRig(null), null);
});
