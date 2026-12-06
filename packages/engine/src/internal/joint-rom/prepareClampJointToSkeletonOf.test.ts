import type { AutoMovieHumanoidBone, IAutoMovieAngleRange, IAutoMovieBone, IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMovieJointPose, IAutoMovieSkeleton, IAutoMovieTransform } from "@automovie/interface";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { throwsError } from "../../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClampJointToSkeletonOf } from "./prepareClampJointToSkeletonOf";
import { prepareJointToQuaternion } from "../pose-resolution/prepareJointToQuaternion";

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

test("clamps joints using the effective skeleton constraint and axes", (): void => {
  /** A transform at rest. */
  const REST: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };

  /** The axes of a plain right-handed basis, X flexion, Y abduction, Z twist. */
  const VALID: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
  };

  /** A bone with an optional constraint and axes. */
  function bone(
    name: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint | null,
    axes?: IAutoMovieJointAxes,
  ): IAutoMovieBone {
    return {
      bone: name,
      parent: null,
      rest: REST,
      constraint,
      ...(axes === undefined ? {} : { axes }),
    };
  }

  /** The angles of a joint in the order flexion, abduction, twist. */
  function angles(joint: IAutoMovieJointPose): (number | null)[] {
    return [joint.flexion, joint.abduction, joint.twist];
  }

  /** A joint pose with the given angles. */
  function joint(
    name: AutoMovieHumanoidBone,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieJointPose {
    return { bone: name, flexion, abduction, twist };
  }

  /** A constraint with a flexion interval only. */
  function hinge(range: IAutoMovieAngleRange): IAutoMovieJointConstraint {
    return {
      flexion: range,
      abduction: null,
      twist: null,
    };
  }

  /**
   * The swing-twist gated constraint: flexion and abduction +-30, twist +-15 from
   * rest.
   */
  const GATED: IAutoMovieJointConstraint = {
    flexion: { min: -30, max: 30 },
    abduction: { min: -30, max: 30 },
    twist: { min: -90, max: 90 },
    swingTwist: { twist: { min: -15, max: 15 } },
  };

  const first: IAutoMovieSkeleton = {
    id: "current-rig",
    bones: [
      bone("leftLowerArm", hinge({ min: -10, max: 20 })),
      bone("leftLowerArm", hinge({ min: -40, max: 50 })),
    ],
  };
  assert.deepEqual(
    angles(
      prepareClampJointToSkeletonOf(
        "leftLowerArm",
        first,
      )(joint("leftLowerArm", 35, 31, null)),
    ),
    [20, 0, null],
    "the first declaration",
  );
  const sides: IAutoMovieJointPose = joint("rightLowerArm", 7, 31, null);
  const nullFirst: IAutoMovieSkeleton = {
    id: "current-rig",
    bones: [
      bone("rightLowerArm", null),
      bone("rightLowerArm", {
        flexion: { min: -1, max: 1 },
        abduction: { min: -1, max: 1 },
        twist: { min: -1, max: 1 },
      }),
    ],
  };
  assert.deepEqual(
    [{ id: "current-rig", bones: [] }, nullFirst].map(
      (skeleton: IAutoMovieSkeleton): (number | null)[] =>
        angles(
          prepareClampJointToSkeletonOf(
            "rightLowerArm",
            skeleton,
          )(sides),
        ),
    ),
    [
      [7, 0, null],
      [7, 0, null],
    ],
    "the hinge fallback",
  );
  const range: IAutoMovieAngleRange = { min: -10, max: 20 };
  const plain: IAutoMovieSkeleton = {
    id: "current-rig",
    bones: [bone("leftLowerArm", hinge(range))],
  };
  function read(): (number | null)[] {
    const clamp = prepareClampJointToSkeletonOf(
      "leftLowerArm",
      plain,
    );
    return [35, -40].map(
      (flexion: number): number | null =>
        clamp(joint("leftLowerArm", flexion, null, null)).flexion,
    );
  }
  const before: (number | null)[] = read();
  range.min = -4;
  range.max = 7;
  assert.deepEqual(
    [before, read()],
    [
      [20, -10],
      [7, -4],
    ],
    "bounds mutated between calls",
  );
  const axial: IAutoMovieJointPose = joint("spine", 0, 0, 50);
  const expected: { x: number; y: number; z: number; w: number } = {
    x: 0,
    y: 0,
    z: Math.sin(Math.PI / 24),
    w: Math.cos(Math.PI / 24),
  };
  const compose = prepareJointToQuaternion(VALID);
  function clipped(skeleton: IAutoMovieSkeleton): boolean {
    const out: IAutoMovieJointPose =
      prepareClampJointToSkeletonOf(
        "spine",
        skeleton,
      )(axial);
    return (
      nclose(out.flexion!, 0, 1e-9) &&
      nclose(out.abduction!, 0, 1e-9) &&
      nclose(out.twist!, 15, 1e-9) &&
      qclose(
        compose(out),
        expected,
        1e-9,
      )
    );
  }
  const zeroFlexion: IAutoMovieJointAxes = {
    ...VALID,
    flexion: { x: 0, y: 0, z: 0 },
  };
  const current: IAutoMovieBone = bone("spine", GATED, VALID);
  const changing: IAutoMovieSkeleton = { id: "current-rig", bones: [current] };
  function refused(skeleton: IAutoMovieSkeleton): boolean {
    return throwsError(
      (): IAutoMovieJointPose =>
        prepareClampJointToSkeletonOf(
          "spine",
          skeleton,
        )(axial),
      "axes.flexion",
    );
  }
  const results: boolean[] = [
    clipped({
      id: "current-rig",
      bones: [
        bone("spine", GATED, zeroFlexion),
        bone("spine", GATED, VALID),
        bone("spine", GATED),
      ],
    }),
    refused({
      id: "current-rig",
      bones: [
        bone("spine", GATED, VALID),
        bone("spine", GATED, zeroFlexion),
        bone("spine", GATED),
      ],
    }),
    clipped(changing),
  ];
  current.axes = zeroFlexion;
  results.push(refused(changing));
  current.axes = { ...VALID };
  results.push(clipped(changing));
  assert.deepEqual(
    results,
    [
    true,
    true,
    true,
    true,
    true,
  ],
    "gated axial clip and axes",
  );
  const hips: IAutoMovieJointPose = joint("hips", 5, 999, null);
  assert.equal(
    prepareClampJointToSkeletonOf("hips", {
      id: "current-rig",
      bones: [bone("hips", null, zeroFlexion)],
    })(hips) === hips,
    true,
    "an unconstrained joint is returned as is",
  );
});
