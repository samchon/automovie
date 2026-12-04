import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  type AutoMovieEngineKinematicsTypes,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMomentum,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { airbornePlaced } from "../../../../test/src/features/internal/airbornePlaced";
import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_kinematics_resolve_momentum_rates(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const placeSingle = airbornePlaced(["hips"]);
  const placePair = airbornePlaced(["hips", "spine"]);
  const model: IAutoMovieResolveCenterOfMass.IModel = {
    mass: 2,
    segments: [
      {
        bone: "hips",
        mass: 2,
        point: { x: 1, y: 0, z: 0 },
        inertia: { x: 2, y: 3, z: 4 },
        axes: identity,
      },
    ],
  };
  const bones: IAutoMovieResolvedBones = placeSingle([zero]);
  const rate: Rate = {
    linear: { x: 7, y: 0, z: 0 },
    angular: { x: 0, y: 0, z: 5 },
  };
  const rates: Rates = [];
  rates[AutoMovieEngineBoneIndex.hips] = rate;
  const pose =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose(model);
  const readSingle =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumRates(model);
  const posed: AutoMovieEngineKinematics.IPosedBody = pose(bones);
  const single: IAutoMovieBodyMomentum = readSingle(posed, bones, rates);
  expectMomentum("off-centre spin", single, {
    centre: { x: 1, y: 0, z: 0 },
    velocity: { x: 7, y: 5, z: 0 },
    linear: { x: 14, y: 10, z: 0 },
    angular: { x: 0, y: 0, z: 20 },
  });

  // This result is independent of both the posed centre and current rates.
  single.centre.x = -100;
  single.angular.z = -100;
  assert.ok(
    vclose(posed.centre, { x: 1, y: 0, z: 0 }, 1e-12) &&
    vclose(rate.angular, { x: 0, y: 0, z: 5 }, 1e-12),
    "fresh output owns its centre and angular vector",
  );
  assert.ok(
    vclose(readSingle(posed, bones, rates).angular, { x: 0, y: 0, z: 20 }, 1e-12),
    "an edited result cannot change the next momentum",
  );

  const pair: IAutoMovieResolveCenterOfMass.IModel = {
    mass: 6,
    segments: [
      { bone: "hips", mass: 3, point: zero, inertia: zero, axes: identity },
      { bone: "spine", mass: 3, point: zero, inertia: zero, axes: identity },
    ],
  };
  const pairBones: IAutoMovieResolvedBones = placePair([
    { x: -2, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
  ]);
  const pairRates: Rates = [];
  pairRates[AutoMovieEngineBoneIndex.hips] = {
    linear: { x: 0, y: -4, z: 0 },
    angular: zero,
  };
  pairRates[AutoMovieEngineBoneIndex.spine] = {
    linear: { x: 0, y: 4, z: 0 },
    angular: zero,
  };
  const posePair =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose(pair);
  const readPair =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumRates(pair);
  expectMomentum(
    "point-mass orbit",
    readPair(posePair(pairBones), pairBones, pairRates),
    {
      centre: zero,
      velocity: zero,
      linear: zero,
      angular: { x: 0, y: 0, z: 48 },
    },
  );

  const translatedBones: IAutoMovieResolvedBones = placePair([
    { x: 11, y: 17, z: -19 },
    { x: 15, y: 17, z: -19 },
  ]);
  const translatedRates: Rates = [];
  translatedRates[AutoMovieEngineBoneIndex.hips] = {
    linear: { x: 5, y: -11, z: 11 },
    angular: zero,
  };
  translatedRates[AutoMovieEngineBoneIndex.spine] = {
    linear: { x: 5, y: -3, z: 11 },
    angular: zero,
  };
  expectMomentum(
    "translated orbit",
    readPair(posePair(translatedBones), translatedBones, translatedRates),
    {
      centre: { x: 13, y: 17, z: -19 },
      velocity: { x: 5, y: -7, z: 11 },
      linear: { x: 30, y: -42, z: 66 },
      angular: { x: 0, y: 0, z: 48 },
    },
  );
  const shiftedSingleBones: IAutoMovieResolvedBones = placeSingle([
    { x: 13, y: 17, z: -19 },
  ]);
  const shiftedSingleRates: Rates = [];
  shiftedSingleRates[AutoMovieEngineBoneIndex.hips] = {
    linear: { x: 12, y: -7, z: 11 },
    angular: rate.angular,
  };
  expectMomentum(
    "translated bone-origin spin",
    readSingle(
      pose(shiftedSingleBones),
      shiftedSingleBones,
      shiftedSingleRates,
    ),
    {
      centre: { x: 14, y: 17, z: -19 },
      velocity: { x: 12, y: -2, z: 11 },
      linear: { x: 24, y: -4, z: 22 },
      angular: { x: 0, y: 0, z: 20 },
    },
  );

  const halfRates: Rates = [];
  halfRates[AutoMovieEngineBoneIndex.hips] = {
    linear: { x: 3.5, y: 0, z: 0 },
    angular: { x: 0, y: 0, z: 2.5 },
  };
  expectMomentum(
    "twice the physical duration",
    readSingle(posed, bones, halfRates),
    {
      centre: { x: 1, y: 0, z: 0 },
      velocity: { x: 3.5, y: 2.5, z: 0 },
      linear: { x: 7, y: 5, z: 0 },
      angular: { x: 0, y: 0, z: 10 },
    },
  );
  const massive: IAutoMovieResolveCenterOfMass.IModel = {
    mass: 8,
    segments: [
      { ...model.segments[0]!, mass: 8, inertia: { x: 8, y: 12, z: 16 } },
    ],
  };
  expectMomentum(
    "four times the mass and inertia",
    read(massive, bones, rates),
    {
      centre: { x: 1, y: 0, z: 0 },
      velocity: { x: 7, y: 5, z: 0 },
      linear: { x: 56, y: 40, z: 0 },
      angular: { x: 0, y: 0, z: 80 },
    },
  );

  const quarter: IAutoMovieQuaternion = {
    x: 0,
    y: 0,
    z: Math.SQRT1_2,
    w: Math.SQRT1_2,
  };
  const turned: IAutoMovieResolvedBones = placeSingle([zero], quarter);
  const turnedRates: Rates = [];
  turnedRates[AutoMovieEngineBoneIndex.hips] = {
    linear: zero,
    angular: { x: 1, y: 0, z: 0 },
  };
  const principalTurned: IAutoMovieResolveCenterOfMass.IModel = {
    ...model,
    segments: [{ ...model.segments[0]!, axes: quarter }],
  };
  expectMomentum(
    "rotated bone-local principal frame",
    read(principalTurned, bones, turnedRates),
    {
      centre: { x: 1, y: 0, z: 0 },
      velocity: zero,
      linear: zero,
      angular: { x: 3, y: 0, z: 0 },
    },
  );
  expectMomentum(
    "rotated anisotropic principal frame",
    readSingle(pose(turned), turned, turnedRates),
    {
      centre: { x: 0, y: 1, z: 0 },
      velocity: { x: 0, y: 0, z: 1 },
      linear: { x: 0, y: 0, z: 2 },
      angular: { x: 3, y: 0, z: 0 },
    },
  );

  const masslessSpin: IAutoMovieResolveCenterOfMass.IModel = {
    mass: 2,
    segments: [
      model.segments[0]!,
      {
        bone: "spine",
        mass: 0,
        point: zero,
        inertia: { x: 0, y: 0, z: 2 },
        axes: identity,
      },
    ],
  };
  const withSpine: IAutoMovieResolvedBones = placePair([zero, zero]);
  const withSpineRates: Rates = rates.slice();
  withSpineRates[AutoMovieEngineBoneIndex.spine] = {
    linear: zero,
    angular: { x: 0, y: 0, z: 3 },
  };
  const posedWithSpine: AutoMovieEngineKinematics.IPosedBody =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose(masslessSpin)(
      withSpine,
    );
  const readMasslessSpin =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumRates(
      masslessSpin,
    );
  expectMomentum(
    "zero-mass intrinsic spin is retained",
    readMasslessSpin(posedWithSpine, withSpine, withSpineRates),
    {
      centre: { x: 1, y: 0, z: 0 },
      velocity: { x: 7, y: 5, z: 0 },
      linear: { x: 14, y: 10, z: 0 },
      angular: { x: 0, y: 0, z: 26 },
    },
  );

  refused("missing posed bone", (): unknown => readSingle(posed, [], rates));
  refused("missing bone rate", (): unknown => readSingle(posed, bones, []));
  refused("missing zero-mass part's spin rate", (): unknown =>
    readMasslessSpin(posedWithSpine, withSpine, rates),
  );
  refused("zero total mass", (): unknown =>
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumRates({
      ...model,
      mass: 0,
    })(posed, bones, rates),
  );
  refused("inconsistent ordered total mass", (): unknown =>
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumRates({
      ...model,
      mass: 3,
    })(posed, bones, rates),
  );
  refused("missing posed part", (): unknown =>
    readSingle({ ...posed, parts: [] }, bones, rates),
  );
  refused("part mass differs from model", (): unknown =>
    readSingle(
      { ...posed, parts: [{ ...posed.parts[0]!, mass: 3 }] },
      bones,
      rates,
    ),
  );
  refused("negative part mass", (): unknown =>
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumRates({
      ...model,
      segments: [{ ...model.segments[0]!, mass: -2 }],
    })({ ...posed, parts: [{ ...posed.parts[0]!, mass: -2 }] }, bones, rates),
  );
}

type Rate = AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate;

type Rates = (Rate | undefined)[];

/** Read one instant of a distinct mass model. */
function read(
  model: IAutoMovieResolveCenterOfMass.IModel,
  bones: IAutoMovieResolvedBones,
  rates: Rates,
): IAutoMovieBodyMomentum {
  const pose =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose(model);
  return AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumRates(model)(
    pose(bones),
    bones,
    rates,
  );
}

/** Compare every observable SI vector with a finite-aware binary64 bound. */
function expectMomentum(
  label: string,
  actual: IAutoMovieBodyMomentum,
  expected: IAutoMovieBodyMomentum,
): void {
  const fields: readonly (keyof IAutoMovieBodyMomentum)[] = [
    "centre",
    "velocity",
    "linear",
    "angular",
  ];
  for (const field of fields)
    assert.ok(vclose(actual[field], expected[field], 1e-12), `${label}: ${field}`);
}

/**
 * Assert outside the helper's catch, so the assertion cannot become its own
 * refusal.
 */
function refused(label: string, operation: () => unknown): void {
  assert.ok(throwsError(operation), `centroidal momentum refuses ${label}`);
}
