import type {
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "../index";

const UNIT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const HALF: number = Math.SQRT1_2;
const DISTAL: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
  twistPlacement: "distal",
};

function orientation(
  actual: IAutoMovieQuaternion,
  expected: IAutoMovieQuaternion,
): void {
  const dot =
    actual.x * expected.x +
    actual.y * expected.y +
    actual.z * expected.z +
    actual.w * expected.w;
  const sign = dot < 0 ? -1 : 1;
  for (const axis of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(sign * actual[axis] - expected[axis]) <= 1e-12, axis);
}

function degrees(
  actual: IAutoMovieResolvedJointAngles,
  flexion: number,
  abduction: number,
  twist: number,
): void {
  for (const [axis, expected] of Object.entries({
    flexion,
    abduction,
    twist,
  }) as [keyof IAutoMovieResolvedJointAngles, number][])
    assert.ok(Math.abs(actual[axis] - expected) <= 1e-9, axis);
}

describe("joint rotation", () => {
  test("composes and reads the independent default channels", () => {
    const compose = AutoMovieEngineKinematics.prepareJointToQuaternion();
    const read = AutoMovieEngineKinematics.prepareDecomposeJointRotation();
    const cases = [
      [{ flexion: null, abduction: null, twist: null }, UNIT, [0, 0, 0]],
      [
        { flexion: 90, abduction: null, twist: null },
        { x: HALF, y: 0, z: 0, w: HALF },
        [90, 0, 0],
      ],
      [
        { flexion: null, abduction: 90, twist: null },
        { x: 0, y: 0, z: HALF, w: HALF },
        [0, 90, 0],
      ],
      [
        { flexion: null, abduction: null, twist: 90 },
        { x: 0, y: HALF, z: 0, w: HALF },
        [0, 0, 90],
      ],
    ] as const;
    for (const [joint, expected, angles] of cases) {
      orientation(compose(joint), expected);
      degrees(read(expected), angles[0], angles[1], angles[2]);
    }
  });

  test("keeps twist placement and custom axis direction in the rotation product", () => {
    const pose = { flexion: 90, abduction: null, twist: 90 };
    orientation(AutoMovieEngineKinematics.prepareJointToQuaternion()(pose), {
      x: 0.5,
      y: 0.5,
      z: -0.5,
      w: 0.5,
    });
    const custom: IAutoMovieJointAxes = {
      ...DISTAL,
      flexion: { x: 2, y: 0, z: 0 },
      twist: { x: 0, y: 0, z: 4 },
    };
    orientation(
      AutoMovieEngineKinematics.prepareJointToQuaternion(custom)(pose),
      {
        x: 0.5,
        y: -0.5,
        z: 0.5,
        w: 0.5,
      },
    );
    degrees(
      AutoMovieEngineKinematics.prepareDecomposeJointRotation(custom)({
        x: 0,
        y: 0,
        z: HALF,
        w: HALF,
      }),
      0,
      0,
      90,
    );
  });

  test("uses the admissible alternate chart in a reversed clinical frame", () => {
    const radians = (125 * Math.PI) / 360;
    const turn: IAutoMovieQuaternion = {
      x: Math.sin(radians),
      y: 0,
      z: 0,
      w: Math.cos(radians),
    };
    const unrestricted =
      AutoMovieEngineKinematics.prepareDecomposeJointRotation(DISTAL);
    const constrained = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
      DISTAL,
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
    const clinical = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
      DISTAL,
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
    assert.ok(Math.abs(unrestricted(turn).flexion - 55) <= 1e-9);
    degrees(constrained(turn), 125, 0, 0);
    degrees(clinical(turn), -105, 0, 0);
  });

  test("chooses zero flexion at the abduction singularity", () => {
    const read = AutoMovieEngineKinematics.prepareDecomposeJointRotation({
      flexion: { x: 0, y: 1, z: 0 },
      abduction: { x: 0, y: 0, z: 1 },
      twist: { x: 1, y: 0, z: 0 },
    });
    degrees(read({ x: 0, y: 0, z: HALF, w: HALF }), 0, 90, 0);
  });

  test("maps the neutral and signed abduction of a prepared shoulder", () => {
    const axes = AutoMovieEngineHumanoidJointAxes.leftUpperArm;
    const frame = AutoMovieEngineHumanoidRestFrame.leftUpperArm;
    const compose = AutoMovieEngineKinematics.prepareJointToQuaternion(
      axes,
      frame,
    );
    const read = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
      axes,
      frame,
    );
    orientation(compose({ flexion: null, abduction: 90, twist: null }), UNIT);
    orientation(compose({ flexion: null, abduction: 180, twist: null }), {
      x: 0,
      y: 0,
      z: HALF,
      w: HALF,
    });
    degrees(read({ x: 0, y: 0, z: HALF, w: HALF }), 0, 180, 0);
  });
});

describe("alternateRigJointAngles", () => {
  test("uses the twist placement and keeps the handed full-turn alias", () => {
    const source = { flexion: 15, abduction: -30, twist: 45 };
    const alternate = AutoMovieEngineKinematics.alternateRigJointAngles;
    assert.deepEqual(alternate(source, "proximal", 1), {
      flexion: 195,
      abduction: 210,
      twist: 225,
    });
    assert.deepEqual(alternate(source, undefined, 1), {
      flexion: 195,
      abduction: 210,
      twist: 225,
    });
    assert.deepEqual(alternate(source, "distal", 1), {
      flexion: 165,
      abduction: 150,
      twist: 225,
    });
    assert.deepEqual(alternate(source, "distal", -1), {
      flexion: 165,
      abduction: 150,
      twist: -135,
    });
  });
});
