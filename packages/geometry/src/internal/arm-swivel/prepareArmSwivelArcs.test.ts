import type {
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DEFAULT_HUMANOID_ROM } from "../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";
import { ROM_TOLERANCE } from "../joint-rom/ROM_TOLERANCE";
import { prepareScanJointRom } from "../joint-rom/prepareScanJointRom";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { prepareJointToQuaternionOnBasis } from "../kinematics/joint-rotation/prepareJointToQuaternionOnBasis";
import { prepareSwingTwistRange } from "../kinematics/swing-twist/prepareSwingTwistRange";
import { prepareDecomposeJointRotation } from "../pose-resolution/prepareDecomposeJointRotation";
import { inverse, multiply, prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { shortestDegrees } from "../scalar-arithmetic/scalarArithmetic/shortestDegrees";
import { add, dot, normalize, scale } from "../vectors/vector3";
import type { ArmSwivelArcs } from "./ArmSwivelArcs";
import type { IArmSwivelJoint } from "./IArmSwivelJoint";
import type { IArmSwivelKey } from "./IArmSwivelKey";
import type { IArmSwivelProps } from "./IArmSwivelProps";
import { prepareArmSwivelArcs } from "./prepareArmSwivelArcs";

type Side = "left" | "right";
type Angles = readonly [flexion: number, abduction: number, twist: number];

/** A rest rotation that is no identity, so an omitted factor shows. */
const REST: IAutoMovieQuaternion = prepareAxisAngle(
  normalize({ x: 0.3, y: -0.8, z: 0.5 }),
)(23);

function joint(
  bone: IArmSwivelJoint["bone"],
  constraint?: IAutoMovieJointConstraint,
): IArmSwivelJoint {
  return {
    bone,
    axes: HUMANOID_JOINT_AXES[bone]!,
    frame: HUMANOID_REST_FRAMES[bone],
    constraint: constraint ?? DEFAULT_HUMANOID_ROM[bone]!,
    rest: REST,
  };
}

function arm(side: Side, carried: boolean): IArmSwivelProps {
  const lower = joint(`${side}LowerArm`);
  const hand: IArmSwivelJoint = {
    ...joint(`${side}Hand`),
    rest: { x: 0, y: 0, z: 0, w: 1 },
  };
  return {
    upper: joint(`${side}UpperArm`),
    lower,
    hand,
    carry: carried ? (dot(hand.axes.twist, lower.axes.twist) < 0 ? -1 : 1) : null,
  };
}

function local(of: IArmSwivelJoint, [flexion, abduction, twist]: Angles): IAutoMovieQuaternion {
  return multiply(
    of.rest,
    prepareJointToQuaternionOnBasis(of.axes, of.frame)({ flexion, abduction, twist }),
  );
}

/** The pose of given clinical angles, whose wrist fixes the swivel axis. */
function pose(
  props: IArmSwivelProps,
  upper: Angles,
  lower: Angles,
  hand: Angles | null,
): IArmSwivelKey {
  const parent: IAutoMovieQuaternion = prepareAxisAngle(
    normalize({ x: 1, y: 2, z: -1 }),
  )(37);
  const humerus: IAutoMovieQuaternion = multiply(parent, local(props.upper, upper));
  const forearm: IAutoMovieQuaternion = multiply(humerus, local(props.lower, lower));
  const axis: IAutoMovieVector3 = normalize(
    add(
      scale(rotateVector(humerus, props.upper.axes.twist), 0.29),
      scale(rotateVector(forearm, props.lower.axes.twist), 0.25),
    ),
  );
  return {
    parent,
    upper: humerus,
    lower: forearm,
    axis,
    hand: hand === null ? null : multiply(forearm, local(props.hand, hand)),
  };
}

/**
 * The greatest excess a fitted pose reports at a swivel: the arm is turned by
 * quaternion products, each joint decomposed and scanned as the fit does.
 */
function prepareOracle(props: IArmSwivelProps): (key: IArmSwivelKey, swivel: number) => number {
  const [upper, lower, hand] = [props.upper, props.lower, props.hand].map((of) => {
    const constraint: IAutoMovieJointConstraint = of.constraint!;
    const scan = prepareScanJointRom(of.bone, constraint, constraint.swingTwist
      ? prepareSwingTwistRange(of.bone, { axes: of.axes, frame: of.frame }, constraint)
      : undefined);
    const angles = prepareDecomposeJointRotation(of.axes, of.frame, {
      bone: of.bone,
      constraint: of.constraint,
    });
    return {
      local: (parent: IAutoMovieQuaternion, world: IAutoMovieQuaternion) =>
        multiply(inverse(of.rest), multiply(inverse(parent), world)),
      angles,
      excess: (at: ReturnType<typeof angles>, rotation?: IAutoMovieQuaternion): number => {
        let most: number = 0;
        scan({ bone: of.bone, ...at }, (_axis, _actual, excess) => {
          most = Math.max(most, excess);
        }, rotation);
        return most;
      },
    };
  }) as [Reader, Reader, Reader];
  const split = prepareDecomposeJointRotation(props.hand.axes, props.hand.frame);
  return (key, swivel) => {
    const turn: IAutoMovieQuaternion = prepareAxisAngle(key.axis)(swivel);
    const proximal: IAutoMovieQuaternion = multiply(turn, key.upper);
    const distal: IAutoMovieQuaternion = multiply(turn, key.lower);
    const shoulder: IAutoMovieQuaternion = upper.local(key.parent, proximal);
    const elbow: IAutoMovieQuaternion = lower.local(proximal, distal);
    const bent = lower.angles(elbow);
    const above: number = upper.excess(upper.angles(shoulder), shoulder);
    if (key.hand === null) return Math.max(above, lower.excess(bent, elbow));
    const wrist: IAutoMovieQuaternion = hand.local(distal, key.hand);
    if (props.carry === null)
      return Math.max(above, lower.excess(bent, elbow), hand.excess(hand.angles(wrist), wrist));
    const parts = split(wrist);
    return Math.max(
      above,
      lower.excess({
        ...bent,
        twist: shortestDegrees(bent.twist! + props.carry * parts.twist!),
      }),
      hand.excess({ ...parts, twist: 0 }),
    );
  };
}
interface Reader {
  local: (parent: IAutoMovieQuaternion, world: IAutoMovieQuaternion) => IAutoMovieQuaternion;
  angles: ReturnType<typeof prepareDecomposeJointRotation>;
  excess: (
    at: ReturnType<ReturnType<typeof prepareDecomposeJointRotation>>,
    rotation?: IAutoMovieQuaternion,
  ) => number;
}

function admits(result: ArmSwivelArcs, swivel: number): boolean {
  if (result.type !== "feasible") return false;
  return (
    result.arcs === "all" ||
    result.arcs.some(
      ({ from, to }) =>
        (from <= swivel && swivel <= to) || (from <= swivel + 360 && swivel + 360 <= to),
    )
  );
}

/** Compare membership over the turn and the excess at every arc's end. */
function compare(
  result: ArmSwivelArcs,
  excess: (swivel: number) => number,
  steps: number,
): void {
  const skipped: number[] =
    result.type === "feasible" && result.arcs !== "all"
      ? result.arcs.flatMap(({ from, to }) => [from, to % 360])
      : [];
  for (let step: number = 0; step < steps; ++step) {
    const swivel: number = ((step + 0.37) * 360) / steps;
    const actual: number = excess(swivel);
    // Off an end by more than the solver's width, or by a readable excess.
    if (
      skipped.some((end) => Math.abs(end - swivel) < 1e-5) ||
      Math.abs(actual - ROM_TOLERANCE) < 1e-6
    )
      continue;
    assert.equal(
      admits(result, swivel),
      actual <= ROM_TOLERANCE,
      `swivel ${swivel} exceeds by ${actual}: ${JSON.stringify(result)}`,
    );
  }
  for (const end of skipped) {
    assert.ok(Math.abs(excess(end) - ROM_TOLERANCE) < 1e-4, `${excess(end)} at ${end}`);
  }
}

/** A deterministic sequence in [0, 1), the multiples of the golden ratio. */
function sequence(): () => number {
  let state: number = 0.5;
  return () => {
    state = (state + 0.6180339887498949) % 1;
    return state;
  };
}

describe("prepareArmSwivelArcs", () => {
  for (const side of ["left", "right"] as const)
    for (const wrist of ["none", "kept", "carried"] as const)
      test(`agrees with the fit's own excess on the ${side} arm, wrist twist ${wrist}`, () => {
        const props = arm(side, wrist === "carried");
        const solve = prepareArmSwivelArcs(props);
        const oracle = prepareOracle(props);
        const next = sequence();
        const seen = new Set<string>();
        for (let index: number = 0; index < 24; ++index) {
          const within = (low: number, high: number): number => low + (high - low) * next();
          const key = pose(
            props,
            [within(-40, 170), within(-20, 170), within(-100, 120)],
            [within(5, 145), 0, wrist === "kept" ? 0 : within(-80, 80)],
            wrist === "none" ? null : [within(-70, 60), within(-25, 15), 0],
          );
          const result = solve(key);
          seen.add(result.type);
          compare(result, (swivel) => oracle(key, swivel), 360);
        }
        assert.ok(seen.has("feasible"));
        assert.ok(!seen.has("undecided"));
      });

  test("reads a shoulder by the axes that its own skeleton states", () => {
    const props = arm("left", false);
    const quarter = prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const { flexion, abduction, twist, ...others } = props.upper.axes;
    const turned: IArmSwivelProps = {
      ...props,
      upper: {
        ...props.upper,
        axes: {
          ...others,
          flexion: rotateVector(quarter, flexion),
          abduction: rotateVector(quarter, abduction),
          twist: rotateVector(quarter, twist),
        },
      },
    };
    const solve = prepareArmSwivelArcs(turned);
    const oracle = prepareOracle(turned);
    const next = sequence();
    let bounded: number = 0;
    for (let index: number = 0; index < 12; ++index) {
      const key = pose(turned, [-40 + 200 * next(), 150 * next(), 0], [5 + 100 * next(), 0, 0], null);
      const result = solve(key);
      if (result.type === "feasible" && result.arcs !== "all") ++bounded;
      compare(result, (swivel) => oracle(key, swivel), 360);
    }
    assert.ok(bounded > 0);
  });

  test("reads a straight elbow, whose shoulder direction no swivel moves", () => {
    const props = arm("left", true);
    const oracle = prepareOracle(props);
    for (const [upper, twist] of [
      [[0, 90, 0], 0],
      [[40, 60, 20], 30],
      [[0, 0, 0], 0],
    ] as const) {
      const key = pose(props, upper, [0, 0, twist], [10, 5, 0]);
      compare(prepareArmSwivelArcs(props)(key), (swivel) => oracle(key, swivel), 360);
    }
  });

  test("admits every swivel of an unlimited arm", () => {
    const props = arm("right", false);
    const free: IArmSwivelProps = {
      ...props,
      upper: { ...props.upper, constraint: null },
      lower: { ...props.lower, constraint: null },
      hand: { ...props.hand, constraint: null },
    };
    const result = prepareArmSwivelArcs(free)(pose(props, [30, 40, 10], [90, 0, 0], [0, 0, 0]));
    assert.ok(result.type === "feasible" && result.arcs === "all");
  });

  test("refuses an elbow past its range apart from the swivel", () => {
    const props = arm("left", true);
    const result = prepareArmSwivelArcs(props)(pose(props, [30, 40, 0], [155, 0, 0], [0, 0, 0]));
    assert.ok(result.type === "fixed");
    assert.deepEqual(
      result.limits.map(({ joint, axis }) => [joint, axis]),
      [["leftLowerArm", "flexion"]],
    );
    assert.ok(Math.abs(result.limits[0]!.excessDegrees - 5) < 1e-9);
  });

  test("witnesses an arm that no swivel admits with its least excess", () => {
    // A twist passes through a whole turn with the swivel, so only a shoulder
    // that may twist freely is refused by its swing alone.
    const base = arm("left", true);
    const shoulder: IAutoMovieJointConstraint = base.upper.constraint!;
    const props: IArmSwivelProps = {
      ...base,
      upper: {
        ...base.upper,
        constraint: {
          ...shoulder,
          swingTwist: { ...shoulder.swingTwist!, twist: { min: -180, max: 180 } },
        },
      },
    };
    const oracle = prepareOracle(props);
    const solve = prepareArmSwivelArcs(props);
    const next = sequence();
    let empty: number = 0;
    for (let index: number = 0; index < 60; ++index) {
      const key = pose(props, [-180 + 360 * next(), 180 * next(), 0], [10 * next(), 0, 0], null);
      const result = solve(key);
      if (result.type !== "empty") continue;
      ++empty;
      let least: number = Infinity;
      for (let swivel: number = 0; swivel < 360; swivel += 0.5)
        least = Math.min(least, oracle(key, swivel));
      const { swivel, limits } = result.witness;
      const excess: number = limits[0]!.excessDegrees;
      assert.ok(least > ROM_TOLERANCE);
      assert.deepEqual([limits[0]!.joint, limits[0]!.axis], ["leftUpperArm", "swing"]);
      assert.ok(Math.abs(excess - oracle(key, swivel)) < 1e-9);
      assert.ok(excess <= least + ROM_TOLERANCE, `${excess} ${least}`);
    }
    assert.ok(empty >= 5, `${empty}`);
  });

  test("leaves a limit that couples two axes undecided, never empty", () => {
    const props = arm("left", true);
    const coupled: IArmSwivelProps = {
      ...props,
      hand: { ...props.hand, constraint: { ...props.hand.constraint!, swingDeg: 60 } },
    };
    const result = prepareArmSwivelArcs(coupled)(pose(props, [30, 40, 0], [90, 0, 0], [0, 0, 0]));
    assert.ok(result.type === "undecided");
    assert.ok(result.undecided.some(({ joint, boundDegrees }) => joint === "leftHand" && boundDegrees === null));
  });
});
