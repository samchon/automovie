import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { makeRng, randomUnitQuaternion } from "../../../../test/src/features/internal/random";

/** Rounding of one `atan2` and `asin` extraction. */
const ROUNDING: number = 1e-9;

/** Orientation agreement of a seeded decompose and recompose. */
const ROUND_TRIP: number = 1e-6;

/** Sine and cosine of 45 degrees, the half of a quarter turn. */
const HALF_ROOT_TWO: number = Math.SQRT1_2;

export function test_engine_kinematics_decompose_joint_rotation(): void {
  const decompose = AutoMovieEngineKinematics.prepareDecomposeJointRotation();
  const compose = AutoMovieEngineKinematics.prepareJointToQuaternion();
  const flexed: IAutoMovieResolvedJointAngles = decompose({
    x: HALF_ROOT_TWO,
    y: 0,
    z: 0,
    w: HALF_ROOT_TWO,
  });
  assert.ok(
    nclose(flexed.flexion, 90, ROUNDING) &&
    nclose(flexed.abduction, 0, ROUNDING) &&
    nclose(flexed.twist, 0, ROUNDING),
    "flexion",
  );
  const twisted: IAutoMovieResolvedJointAngles = decompose({
    x: 0,
    y: HALF_ROOT_TWO,
    z: 0,
    w: HALF_ROOT_TWO,
  });
  assert.ok(
    nclose(twisted.twist, 90, ROUNDING) &&
    nclose(twisted.flexion, 0, ROUNDING) &&
    nclose(twisted.abduction, 0, ROUNDING),
    "twist",
  );
  const rest: IAutoMovieResolvedJointAngles = decompose({
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  });
  assert.ok(
    nclose(rest.flexion, 0, ROUNDING) &&
    nclose(rest.abduction, 0, ROUNDING) &&
    nclose(rest.twist, 0, ROUNDING),
    "the identity",
  );
  const readCustom = AutoMovieEngineKinematics.prepareDecomposeJointRotation({
    flexion: { x: 2, y: 0, z: 0 },
    abduction: { x: 0, y: 0, z: 3 },
    twist: { x: 0, y: 4, z: 0 },
  });
  const custom: IAutoMovieResolvedJointAngles = readCustom({
    x: 0,
    y: Math.sin(Math.PI / 14.4),
    z: 0,
    w: Math.cos(Math.PI / 14.4),
  });
  assert.ok(nclose(custom.twist, 25, ROUNDING), "normalized custom axes");
  const distal: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
    twistPlacement: "distal",
  };
  const halfBent: number = (125 * Math.PI) / 360;
  const bent: IAutoMovieQuaternion = {
    x: Math.sin(halfBent),
    y: 0,
    z: 0,
    w: Math.cos(halfBent),
  };
  const readDistal =
    AutoMovieEngineKinematics.prepareDecomposeJointRotation(distal);
  const readDomain = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    distal,
    undefined,
    {
      bone: "leftLowerArm",
      constraint: {
        flexion: { min: 0, max: 140 },
        abduction: null,
        twist: null,
      },
    },
  );
  const inDomain: IAutoMovieResolvedJointAngles = readDomain(bent);
  assert.ok(
    nclose(inDomain.flexion, 125, ROUNDING) &&
    nclose(inDomain.abduction, 0, ROUNDING) &&
    nclose(inDomain.twist, 0, ROUNDING),
    "the domain keeps 125 degrees",
  );
  assert.ok(nclose(readDistal(bent).flexion, 55, ROUNDING), "the principal chart reads 55 degrees");
  const readClinical = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    distal,
    { flexion: { sign: -1, neutral: 20 } },
    {
      bone: "leftLowerArm",
      constraint: {
        flexion: { min: -110, max: 20 },
        abduction: null,
        twist: null,
      },
    },
  );
  const clinical: IAutoMovieResolvedJointAngles = readClinical(bent);
  assert.ok(nclose(clinical.flexion, -105, ROUNDING), "a reversed, offset frame");
  const readLock = AutoMovieEngineKinematics.prepareDecomposeJointRotation({
    flexion: { x: 0, y: 1, z: 0 },
    abduction: { x: 0, y: 0, z: 1 },
    twist: { x: 1, y: 0, z: 0 },
  });
  const lock: IAutoMovieResolvedJointAngles = readLock({
    x: 0,
    y: 0,
    z: HALF_ROOT_TWO,
    w: HALF_ROOT_TWO,
  });
  assert.ok(
    nclose(lock.flexion, 0, ROUNDING) && nclose(lock.abduction, 90, ROUNDING),
    "gimbal lock",
  );
  const rng: () => number = makeRng(0x2f9a10c3);
  let recomposed: boolean = true;
  for (let index: number = 0; index < 256; ++index) {
    const q: IAutoMovieQuaternion = randomUnitQuaternion(rng);
    recomposed &&= qclose(compose(decompose(q)), q, ROUND_TRIP);
  }
  assert.ok(recomposed, "seeded round trips");
}
