import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  AutoMovieCoreRomTolerance,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionContactFreedom,
} from "@automovie/interface";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { ISwept } from "../human-arm-trajectory-sweep/ISwept";
import type { IHumanArmTrajectoryContextProblem } from "../kinematics/IHumanArmTrajectoryContextProblem";
import { prepareHumanArmTrajectoryContext } from "../prepareHumanArmTrajectoryContext";
import { prepareOptimise } from "../timing/human-arm-optimiser/prepareOptimise";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import { prepareReadHumanArmKnots } from "../timing/prepareReadHumanArmKnots";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";
import { prepareReadHumanArmTrajectoryAdmission } from "./prepareReadHumanArmTrajectoryAdmission";
import { readHumanArmTrajectoryChanges } from "./readHumanArmTrajectoryChanges";
import { prepareHumanArmTrajectoryInvalid } from "./prepareHumanArmTrajectoryInvalid";
import { prepareHumanArmTrajectoryJacobians } from "./prepareHumanArmTrajectoryJacobians";
import { prepareHumanArmTrajectoryLimitRows } from "./prepareHumanArmTrajectoryLimitRows";
import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { HUMAN_ARM_TRAJECTORY_ROTATION } from "../kinematics/HUMAN_ARM_TRAJECTORY_ROTATION";
import { preparePinnedHumanArmContact } from "../../arm-contact/preparePinnedHumanArmContact";

/** The resting shoulder's abduction, degrees: the upper arm held off the trunk. */
const ABDUCTION: number = 15;

/**
 * The box's half size, metres: smaller than a fingertip's spacing from the
 * next finger, so only the index distal reaches it.
 */
const HALF: number = 0.004;

/**
 * How far the fingertip sits inside the box, metres: past the planner's
 * millimetre, within a pad's yield (`PAD`).
 */
const SUNK: number = 0.002;

/** The depth the index pad is declared pressed to, metres: a pad's 1.83 mm yield. */
const PAD: number = 0.00183;

/**
 * The worst excess of the average man's hanging right arm, read still at rest,
 * with a small rigid box 2 mm over the tip of his right index distal phalanx,
 * along the phalanx and nowhere near any other part of the arm.
 */
async function prepareReadPressed(): Promise<(pressed?: readonly AutoMovieHumanoidBone[]) => number> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { rightUpperArm: [0, ABDUCTION, 0] },
    limbs: {},
  }).pose;
  const rest: IAutoMovieMotionHumanArmAngles.IAngles = prepareHumanArmAnglesAngles("right")(pose);

  // The index distal capsule's tip sphere, in the world.
  const bone: IAutoMovieResolvedBone =
    body.poseResolution.resolveMap(pose)[AutoMovieCoreBoneIndex.rightIndexDistal]!;
  const capsule: Extract<IAutoMoviePhysicalShape, { kind: "capsule" }> = body.profile.segments
    .find((s: IAutoMoviePhysicalSegment): boolean => s.bone === "rightIndexDistal")!
    .shapes.find(
      (s: IAutoMoviePhysicalShape): s is Extract<IAutoMoviePhysicalShape, { kind: "capsule" }> =>
        s.kind === "capsule",
    )!;
  const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    bone.worldRotation,
    capsule.transform.rotation,
  );
  const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(turn, { x: 0, y: 1, z: 0 });
  const tip: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, capsule.transform.position),
    ),
    AutoMovieCoreVector3.scale(axis, capsule.halfLength),
  );
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: "wood",
    kind: "box",
    halfExtents: { x: HALF, y: HALF, z: HALF },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
  };
  return (pressed?: readonly AutoMovieHumanoidBone[]): number => {
    const external: IAutoMovieMotionHumanColliders.IExternal = {
      subject: "support",
      part: "top",
      pose: {
        position: AutoMovieCoreVector3.add(
          tip,
          AutoMovieCoreVector3.scale(axis, capsule.radius - SUNK + HALF),
        ),
        rotation: turn,
      },
      shapes: [box],
      rigid: true,
      ...(pressed === undefined ? {} : { pressed: { bones: pressed, depth: PAD } }),
    };
    const base: IHumanArmTrajectoryContextProblem["bases"][number] = {
      pose,
      others: [],
      externals: [external],
    };
    const context: IHumanArmTrajectoryModelContext = prepareHumanArmTrajectoryContext(body, ["right"])({
      body,
      times: [0, 0.5, 1],
      bases: [base, base, base],
      ratio: (): number => 0,
      arms: [{ side: "right", rest, sites: [undefined, undefined, undefined] }],
      still: true,
    });
    const at: number[] = [...context.rest[0]!];
    return prepareHumanArmTrajectoryEvaluate(context)([[at, at, at]]).worst.value;
  };
}

describe("prepareHumanArmTrajectoryEvaluate", () => {
  test("a one-arm correction keeps the other body checks and rechecks the crossing", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const setups: IAutoMovieMotionHumanArmGeometry.ISetup[] = [fixture.setup(body, "right"), fixture.setup(body, "left")];
    const frames: IAutoMovieMotionHumanArmGeometry.IFrame[][] = setups.map((setup: IAutoMovieMotionHumanArmGeometry.ISetup): IAutoMovieMotionHumanArmGeometry.IFrame[] => {
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, 0, [0], 1 / 32);
      return [frame, frame, frame];
    });
    const context: IHumanArmTrajectoryModelContext = fixture.context(setups, frames, [0, 1, 2], true);
    context.open = false;
    const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> = prepareHumanArmTrajectoryEvaluate(context);
    const start: number[][][] = setups.map((setup: IAutoMovieMotionHumanArmGeometry.ISetup): number[][] => [fixture.rest(setup), fixture.rest(setup), fixture.rest(setup)]);
    const reading: IHumanArmTrajectoryModelEvaluation = evaluate(start);
    assert.ok(reading.crossing[1]!.length > 0);
    for (const fixedArm of [0, 1]) {
      const moved: number = 1 - fixedArm;
      const pose: number[][][] = structuredClone(start);
      pose[moved]![1]![3] = 90;
      const fresh: IHumanArmTrajectoryModelEvaluation = evaluate(pose);
      const trial: IHumanArmTrajectoryModelEvaluation = evaluate(pose, { reading, laid: [false, true, false], fixedArm });
      assert.deepEqual(trial, fresh);
      assert.equal(trial.placed[fixedArm]![1], reading.placed[fixedArm]![1]);
      assert.equal(trial.pairs[fixedArm]![1]!.deepest, reading.pairs[fixedArm]![1]!.deepest);
      assert.equal(trial.pairs[fixedArm]![1]!.embedded, reading.pairs[fixedArm]![1]!.embedded);
      assert.equal(trial.crossing[1]!.length, 0);
    }
  });

  test("a still solve reuses its evaluated start only until joint projection changes it", async (): Promise<void> => {
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(await humanFixtureBody("m-average"), "right");
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, 0, [0], 1 / 32);
    const context: IHumanArmTrajectoryModelContext = fixture.context([setup], [[frame, frame, frame]], [0, 1, 2], true);
    context.open = false;
    context.bounds[0]![3] = [0, 90];
    const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> = prepareHumanArmTrajectoryEvaluate(context);
    const starts: number[] = [];
    const solve: ReturnType<typeof prepareOptimise> = prepareOptimise(context, undefined, undefined, false, (...args: Parameters<typeof evaluate>): IHumanArmTrajectoryModelEvaluation => {
      starts.push(args[0][0]![1]![3]!);
      return evaluate(...args);
    });
    for (const elbow of [20, 110]) {
      const x: number[][][] = [[fixture.zero(), fixture.zero(), fixture.zero()]];
      x[0]![1]![3] = elbow;
      const initial: IHumanArmTrajectoryModelEvaluation = evaluate(x);
      const result: ReturnType<typeof solve> = solve(x, undefined, undefined, initial);
      assert.deepEqual(result, prepareOptimise(context)(x));
      assert.deepEqual(starts, elbow === 20 ? [] : [90]);
    }
  });

  test("convex rows use the evaluated skin witness and both held points", async () => {
    const setup = fixture.setup(await humanFixtureBody("m-average"), "right");
    const frame = fixture.frame(setup, 0, [0], 1 / 32);
    const collider = frame.colliders[0]!;
    const pose = collider.pose;
    let reads: number = 0;
    collider.pose = {
      ...pose,
      get position(): IAutoMovieVector3 {
        ++reads;
        return pose.position;
      },
    };
    const site: IHumanArmTrajectoryModelSite = {
      point: fixture.point(1 / 8), contact: fixture.point(0), disc: 0,
      rotation: AutoMovieCoreQuaternion.identity(),
      skinDistance: 1 / 64,
      limits: [
        { contact: fixture.point(1 / 4), bound: 1 / 128 },
        { contact: fixture.point(1 / 8), bound: 1 / 64 },
      ],
    };
    const context: IHumanArmTrajectoryModelContext = {
      ...fixture.context([setup], [[frame, frame, frame]], [0, 1 / 2, 1], false),
      sites: [[undefined, site, undefined]],
    };
    const x: number[][][] = [[fixture.rest(setup), fixture.rest(setup), fixture.rest(setup)]];
    const at = prepareHumanArmTrajectoryEvaluate(context)(x);
    const jac = prepareHumanArmTrajectoryJacobians(context)(x, at);
    reads = 0;
    const rows = prepareHumanArmTrajectoryLimitRows(context, 0, 1, site, (_a, _k, f) => f)(at, jac, 1);
    // Each row keeps the limit less its measured separation and solver tolerance.
    assert.deepEqual(rows.map((row) => row.u), [
      1000 * (1 / 64 - (1 / 8 - 1 / 32)) - HUMAN_ARM_TRAJECTORY_TOLERANCE,
      1000 * (1 / 128 - 1 / 8) - HUMAN_ARM_TRAJECTORY_TOLERANCE,
      1000 * (1 / 64 - 1 / 8) - HUMAN_ARM_TRAJECTORY_TOLERANCE,
    ]);
    assert.equal(reads, 0);
  });

  for (const [title, pressed, admitted] of [
    ["refuses a fingertip 2 mm inside a rigid support it is not pressed on", undefined, false],
    ["admits the index distal declared pressed on the support to its pad's depth", ["rightIndexDistal"], true],
    ["keeps the support's surface for the index distal where only the thumb is pressed", ["rightThumbDistal"], false],
  ] as const)
    test(title, async () => {
      const read = await prepareReadPressed();
      assert.equal(read(pressed) <= HUMAN_ARM_TRAJECTORY_TOLERANCE, admitted);
    });
});

/**
 * At 0.25 s, a straight held arm has a contact-site miss, a harder task point
 * miss, and two directed clearance violations. Clearance is sampled only at
 * requested waypoints. A task point is checked at its own time regardless of
 * that mask. A forward clearance certificate still leaves a reverse collision
 * to check, and an approach state omits the hold's task.
 *
 * Scenarios:
 *
 * 1. Compare the held, masked and approaching reads of the same two directed
 *    clearance pairs and task points.
 * 2. Change only the fifth knot's wrist angle. The first interior edge keeps its
 *    endpoint chord, but the material encounter between them clears.
 */
describe("prepareHumanArmTrajectoryEvaluate model", () => {
  test("reads an obstacle appearing only at the fixed return, even after a masked interval", async () => {
    const setup = fixture.setup(await humanFixtureBody("m-average"), "right");
    const opening = fixture.frame(setup, 0, [0], 1 / 128);
    const centre = fixture.point(0);
    const radius = 1 / 16;
    const closing: IAutoMovieMotionHumanArmGeometry.IFrame = {
      ...opening,
      shapes: [{
        bone: "fixture:return",
        part: setup.body.tangle.parts.length,
        shape: fixture.sphere(radius),
        pose: { position: centre, rotation: AutoMovieCoreQuaternion.identity() },
        centre,
        radius,
      }],
    };
    const times = [0, 1, 2];
    const rows = [times.map(() => fixture.rest(setup))];
    for (const contact of [undefined, [true, false, true]]) {
      const c = { ...fixture.context([setup], [[opening, opening, closing]], times, false), open: false };
      const evaluate = prepareHumanArmTrajectoryEvaluate(c, contact);
      const full = evaluate(rows);
      assert.equal(full.placement.at, 2);
      assert.match(full.placement.what, /fixture:return/);
      assert.ok(full.placement.value >= radius * 1000);
      const incremental = evaluate(rows, { reading: full, laid: [false, true, false] });
      assert.deepEqual(incremental.placement, full.placement);
      assert.equal(incremental.pairs[0]![2]!.deepest, full.pairs[0]![2]!.deepest);
    }
  });

  test("keeps separate witnesses for two fixed obstacles and an approaching one", async (): Promise<void> => {
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
      fixture.setup(await humanFixtureBody("m-average"), "right");
    const clock: number[] = [0, 1, 2, 3, 4];
    function obstacle(x: number, i: number): IAutoMovieMotionHumanArmGeometry.IShape {
      const centre: IAutoMovieVector3 = fixture.point(x);
      const radius: number = 1 / 32;
      return {
        bone: `fixture:obstacle${i}`,
        part: setup.body.tangle.parts.length + i,
        shape: fixture.sphere(radius),
        pose: { position: centre, rotation: AutoMovieCoreQuaternion.identity() },
        centre,
        radius,
      };
    }
    // The hand centre x=t/4 crosses 3/8, 7/8 and 5/4-t/4 at 1.5, 3.5
    // and 2.5 seconds. All integer seconds are outside the three spheres.
    const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] = clock.map(
      (t: number): IAutoMovieMotionHumanArmGeometry.IFrame => ({
        ...fixture.frame(setup, t / 4, [0], 1 / 128),
        shapes: [obstacle(3 / 8, 0), obstacle(7 / 8, 1), obstacle(5 / 4 - t / 4, 2)],
      }),
    );
    const context: IHumanArmTrajectoryModelContext = fixture.context([setup], [frames], clock, false);
    const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
      prepareHumanArmTrajectoryEvaluate(context, [true, false, false, false, true]);
    const rows: number[][] = clock.map((): number[] => fixture.rest(setup));
    const reading: IHumanArmTrajectoryModelEvaluation = evaluate([rows]);
    assert.deepEqual(
      reading.swept[0]![0]!.map(({ shape, from, other }: ISwept): number[] => [shape, from, other]),
      [[0, 1, 2], [1, 3, 4], [2, 2, 3]],
    );
  });

  test("reads a held arm's site and task misses and directed clearance only where asked", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(
      body,
      "left",
    );
    const empty: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
      setup,
      0,
      [],
    );
    const hold: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
      setup,
      0,
      [1 / 128],
      1 / 16,
    );
    const obstacle: number = body.tangle.parts.length;
    hold.shapes = [
      {
        bone: "fixture:external",
        part: obstacle,
        pose: {
          position: fixture.point(-5 / 64),
          rotation: AutoMovieCoreQuaternion.identity(),
        },
        shape: fixture.sphere(1 / 8),
        centre: fixture.point(-5 / 64),
        radius: 1 / 8,
      },
    ];
    hold.body = [
      {
        point: fixture.point(3 / 64),
        part: obstacle,
        corner: 0,
        bone: "fixture:external",
      },
    ];
    const site: IHumanArmTrajectoryModelSite = {
      point: fixture.point(1 / 32),
      contact: fixture.point(0),
      disc: 1 / 64,
      rotation: AutoMovieCoreQuaternion.identity(),
      limits: [{ contact: fixture.point(1 / 16), bound: 1 / 128 }],
    };
    const context: IHumanArmTrajectoryModelContext = {
      ...fixture.context(
        [setup],
        [[empty, hold, empty]],
        [0, 1 / 4, 3 / 4],
        false,
      ),
      sites: [[undefined, site, undefined]],
    };
    const coordinates: number[][][] = [
      [fixture.rest(setup), fixture.rest(setup), fixture.rest(setup)],
    ];
    const siteShort: number = 1000 * (1 / 32 - 1 / 64);
    const limitShort: number = 1000 * (1 / 32 - 1 / 128) + 1;
    const forwardShort: number = 1000 * (1 / 8 - 5 / 64 - 1 / 128);
    const reverseShort: number = 1000 * (1 / 16 - 3 / 64);
  
    const read = prepareHumanArmTrajectoryEvaluate(context, [false, true, false])(
      coordinates,
    );
    assert.deepStrictEqual(read.failing, [
      false,
      true,
      false,
    ], "only the timed hold fails");
    assert.deepStrictEqual({
        term: read.worst.term,
        axis: read.worst.axis,
        at: read.worst.at,
        placement: read.placement.term,
      }, { term: "probe", axis: "region", at: 1, placement: "probe" }, "forward clearance dominates the timed placement");
    assert.ok(read.worst.what.includes("external obstacle fixture:external") &&
        read.worst.what.includes("0.250 s") &&
        nclose(read.worst.value, forwardShort, MERIT_ROUNDING_MM), "the forward diagnostic names the displaced time and pair");
    assert.ok(nclose(
        read.violation,
        forwardShort + reverseShort + siteShort + limitShort,
        MERIT_ROUNDING_MM,
      ), "merit counts the forward, reverse and two task misses");
  
    const masked = prepareHumanArmTrajectoryEvaluate(context, [
      true,
      false,
      false,
    ])(coordinates);
    assert.deepStrictEqual({
        term: masked.worst.term,
        axis: masked.worst.axis,
        at: masked.worst.at,
        failing: masked.failing,
        pairs: [
          masked.pairs[0]![1]!.deepest.length,
          masked.pairs[0]![1]!.embedded.length,
        ],
      }, {
        term: "limit",
        axis: "target",
        at: 1,
        failing: [false, true, false],
        pairs: [0, 0],
      }, "excluding hold clearance keeps the task at its own waypoint");
    assert.ok(nclose(masked.worst.value, limitShort, MERIT_ROUNDING_MM) &&
        nclose(masked.violation, siteShort + limitShort, MERIT_ROUNDING_MM), "the masked merit has exactly the site and task shortfalls");
  
    const atHold: readonly (readonly number[])[] = [fixture.rest(setup)];
    const unproved = prepareHumanArmTrajectoryInvalid(context)(1).hold(atHold);
    const proved = prepareHumanArmTrajectoryInvalid(context)(1, true).hold(
      atHold,
    );
    const approach = prepareHumanArmTrajectoryInvalid(context)(1, true).approach(
      atHold,
    );
    assert.ok(unproved.what.includes("fixture:external") &&
        nclose(unproved.value, forwardShort, MERIT_ROUNDING_MM), "validity without a certificate reads the forward pair");
    assert.ok(proved.what.includes("task point") &&
        proved.what.includes("limits[0]") &&
        proved.what.includes("0.250 s") &&
        proved.what.includes("shown") && proved.what.includes("asked") &&
        nclose(proved.value, limitShort, MERIT_ROUNDING_MM), "a forward certificate leaves the tighter hold task");
    assert.ok(approach.what.includes("external obstacle's fixture:external") &&
        approach.what.includes("leftHand") &&
        nclose(approach.value, reverseShort, MERIT_ROUNDING_MM), "an approach keeps the reverse pair after removing the hold task");
    readMaterialAfterRemoteKnot(setup);
  });

  
  /**
   * The bind rotations are identities and all geometry is collinear. Budget 64
   * binary64 rounding units at the one-metre scale for the FK, the two distance
   * readings, and their sums, converted to millimetres.
   */
  const MERIT_ROUNDING_MM: number = 64 * 1000 * Number.EPSILON;
  
  /**
   * A native material encounter takes the entire minimum-jerk curve. Solving the
   * jerk and snap continuity equations on seconds 0 through 4 with only the last
   * angle nonzero gives `q(1.5) / q(4) = 210705 / 2480128`. A 45-degree turn
   * therefore moves the 1/8-m corner by 8.339 mm at the obstacle's centre. The
   * 1.953-mm sphere no longer contains it. The chord on seconds 1 to 2 still
   * crosses the centre, and knot 4 lies beyond its adjacent knots 0 to 3.
   *
   * The wrist travels the same chord in reverse over the next interval. The two
   * witnesses read the live frames in interval order using one curve per
   * evaluation. A mask leaving only the preceding stationary edge builds none.
   */
  function readMaterialAfterRemoteKnot(
    setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  ): void {
    const base: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
      setup,
      0,
      [0],
    );
    const basis: ReturnType<typeof setup.basis> = setup.basis(
      setup.bones.hand,
      "material witness",
    );
    const corner: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      basis.abduction,
      1 / 8,
    );
    const at: IAutoMovieMotionHumanArmGeometry.IPlaced = preparePlaceHumanArm(
      setup,
      false,
    )(base)(fixture.rest(setup));
    const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      at.wrist,
      AutoMovieCoreQuaternion.rotateVector(at.hand, corner),
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      at.hand,
      basis.flexion,
    );
    const radius: number = 1 / 512;
    const shape: IAutoMovieMotionHumanArmGeometry.IShape = {
      bone: "chest",
      part: setup.body.tangle.parts.findIndex((part) => part.bone === "chest"),
      pose: { position: centre, rotation: AutoMovieCoreQuaternion.identity() },
      shape: fixture.sphere(radius),
      centre,
      radius,
    };
  
    /** The wrist translates along its flexion axis and back from seconds 1 to 3. */
    function frame(seconds: number): IAutoMovieMotionHumanArmGeometry.IFrame {
      return {
        ...base,
        bounds: { ...base.bounds, hand: { centre: corner, radius: 0 } },
        parent: {
          ...base.parent,
          position: AutoMovieCoreVector3.addScaled(
            base.parent.position,
            axis,
            (1 / 2 - Math.min(1, Math.abs(seconds - 2))) / 128,
          ),
        },
        shapes: [shape],
        surface: [{ ...base.surface[0]!, point: corner }],
      };
    }
    let factorizations: number = 0;
    // The spline slices its clock for segment widths once per factorization.
    const times: readonly number[] = new Proxy([0, 1, 2, 3, 4], {
      get(target: number[], key: string | symbol, receiver: unknown): unknown {
        if (key === "slice") ++factorizations;
        return Reflect.get(target, key, receiver);
      },
    });
    const witnessSeconds: number[] = [];
    let witnessTipReads: number = 0;
    const context: IHumanArmTrajectoryModelContext = {
      ...fixture.context([setup], [times.map(frame)], times, false),
      material: {
        parts: [shape.part],
        frame(_: number, t: number): IAutoMovieMotionHumanArmGeometry.IFrame {
          witnessSeconds.push(t);
          const actual: IAutoMovieMotionHumanArmGeometry.IFrame = frame(t);
          return {
            ...actual,
            get tip(): IAutoMovieVector3 {
              ++witnessTipReads;
              return actual.tip;
            },
          };
        },
      },
    };
    const stillWrist: number[][] = times.map(() => fixture.rest(setup));
    const turningWrist: number[][] = [...stillWrist];
    turningWrist[4] = fixture.rest(setup);
    turningWrist[4]![6] = 45;
    prepareHumanArmTrajectoryEvaluate(context, [true, true, false, false, false])(
      [stillWrist],
    );
    assert.equal(factorizations, 0, "a stationary edge prepares no curve");
  
    const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
      prepareHumanArmTrajectoryEvaluate(context);
    const before: IHumanArmTrajectoryModelEvaluation = evaluate([stillWrist]);
    // Convert the distance rounding bound at the wrist's 1/128 m/s travel speed.
    const timeRounding: number = (128 * MERIT_ROUNDING_MM) / 1000;
    assert.ok(witnessSeconds.length === 2 &&
        nclose(witnessSeconds[0]!, 1.5, timeRounding) &&
        nclose(witnessSeconds[1]!, 2.5, timeRounding), "the material frames are read at the two chord midpoints in order");
    assert.equal(factorizations, 1, "two witness intervals share one factor");
    assert.deepStrictEqual([before.swept[0]![1]!.length, before.swept[0]![2]!.length], [2, 2], "each crossing chord gains its material row");
  
    const fresh: IHumanArmTrajectoryModelEvaluation = evaluate([turningWrist]);
    const laid: boolean[] | undefined = readHumanArmTrajectoryChanges([stillWrist], [turningWrist]);
    assert.ok(laid);
    assert.deepEqual(laid, [false, false, false, false, true]);
    const kept: IHumanArmTrajectoryModelEvaluation = evaluate([turningWrist], {
      reading: before,
      laid,
    });
    assert.equal(factorizations, 1, "all three paths have the same knot clock");
    assert.equal(witnessSeconds.length, 6, "each of three paths reads both material witnesses");
    for (const [i, second] of witnessSeconds.entries())
      assert.ok(nclose(second, 1.5 + (i % 2), timeRounding));
    assert.equal(kept.swept[0]![1]![0], before.swept[0]![1]![0]);
    assert.notEqual(kept.swept[0]![2]![0], before.swept[0]![2]![0]);
    for (let k: number = 0; k < 4; ++k)
      assert.equal(kept.placed[0]![k], before.placed[0]![k]);
    assert.notEqual(kept.placed[0]![4], before.placed[0]![4]);
    assert.ok(nclose(kept.violation, fresh.violation, 0));
    assert.ok(nclose(kept.objective, fresh.objective, 0));
    assert.equal(kept.worst.what, fresh.worst.what);
    assert.deepStrictEqual([before.swept[0]![1]!.length, fresh.swept[0]![1]!.length], [2, 1], "a remote turn clears only the native material encounter");
    assert.deepStrictEqual(kept.swept[0]![1]!.length, fresh.swept[0]![1]!.length, "retaining the first interior edge still recomputes its material");
    assert.deepStrictEqual(witnessTipReads, 0, "material witnesses leave the unrelated axis tip unread");

    // Admission uses the actual path, whose equal rows pin both derivatives.
    // The late turn cannot lift the corner off either moving sphere on this
    // path even though it clears both on the free spline above.
    const path = [turningWrist];
    const rates = prepareBoundedHumanArmKnotRates(context)(path);
    const samples = prepareReadHumanArmKnots(times, [1.5, 2.5])(path, rates);
    assert.deepEqual(samples[0]!.map((row) => row[6]), [0, 0]);
    const played = prepareReadHumanArmTrajectoryAdmission(context, times, evaluate)(path, rates);
    assert.deepEqual(played.evaluation.swept[0]!.slice(1, 3).map((rows) => rows.length),
      [2, 2], "both material contacts persist on the projected wrist");
    const direct = prepareHumanArmTrajectoryEvaluate(context, undefined, undefined, "bounded");
    const admitted = direct(path, { reading: before, laid });
    assert.deepEqual(admitted.materialRates, rates);
    assert.deepEqual(admitted.swept, played.evaluation.swept);
    assert.equal(witnessSeconds.length, 10, "each admission reads each material witness once");
  }
});

/**
 * A site's rotation is held exactly only where its goal declares a freedom
 * (`IAutoMovieHumanLimbGoal.freedom`). A goal with none states the rotation as
 * a strong preference: the arm planner weighs the hand's turn off it in the
 * objective and never fails a waypoint on it, so a wrist its range clamps a few
 * degrees off the asked attitude still holds the contact. A declared freedom,
 * `fixed` included, fails the waypoint once the swing left after its free turns
 * passes `HumanArmTrajectoryTerms.TURN`, in the evaluation and in the swivel
 * circle's hold alike.
 *
 * The straight reading arm's contact lands on the site's point at its rest
 * coordinates, so the asked rotation, the hand's turned 5 degrees about one of
 * its own axes, is the only difference from a met site. The angle is read by
 * cos of a quaternion dot, about 1e-6 degrees of rounding, so the objective's
 * squared-angle weight is compared to 1e-3.
 *
 * Scenarios:
 *
 * 1. The defect class it closes, failing before: a site that declares no
 *    freedom and asks a rotation 5 degrees off the hand fails no waypoint, and
 *    the swivel circle's hold accepts the frame.
 * 2. The same site declaring `fixed` fails exactly that waypoint, naming the
 *    hand's 5.00-degree turn, and the circle's hold refuses the frame.
 * 3. A slab freeing the turn about that axis absorbs it: no waypoint fails and
 *    the hold accepts.
 * 4. With or without a freedom, the turn is weighed: the objective rises by
 *    `HUMAN_ARM_TRAJECTORY_ROTATION` times the squared turn over the met
 *    site.
 */
describe("prepareHumanArmTrajectoryEvaluate site attitude", () => {
  test("holds a site's rotation exactly only where its goal declares a freedom, and weighs the turn always", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(
      body,
      "left",
    );
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
      setup,
      0,
      [],
    );
    const hand: IAutoMovieQuaternion = preparePlaceHumanArm(setup, false)(frame)(
      fixture.rest(setup),
    ).hand;
    const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const TURNED: number = 5;
    assert.ok(TURNED > AutoMovieCoreRomTolerance, "the asked turn is past the planner's tolerance");
  
    function read(
      rotation: IAutoMovieQuaternion,
      freedom: IAutoMovieMotionContactFreedom | undefined,
    ): IReading {
      const site: IHumanArmTrajectoryModelSite = {
        point: fixture.point(0),
        contact: fixture.point(0),
        disc: 1 / 64,
        rotation,
        ...(freedom === undefined ? {} : { freedom }),
      };
      const context: IHumanArmTrajectoryModelContext = {
        ...fixture.context(
          [setup],
          [[frame, frame, frame]],
          [0, 1 / 4, 3 / 4],
          false,
        ),
        sites: [[undefined, site, undefined]],
      };
      const coordinates: number[][][] = [
        [fixture.rest(setup), fixture.rest(setup), fixture.rest(setup)],
      ];
      return {
        evaluation: prepareHumanArmTrajectoryEvaluate(context)(coordinates),
        pinned: preparePinnedHumanArmContact(context, 0, 1)(fixture.rest(setup)),
      };
    }
    const asked: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      hand,
      AutoMovieCoreQuaternion.prepareAxisAngle(axis)(TURNED),
    );
  
    // 1. No freedom: the turn is weighed, never failed.
    const weighed: IReading = read(asked, undefined);
    assert.deepStrictEqual(weighed.evaluation.failing, [false, false, false], "a site without a freedom fails no waypoint on its rotation");
    assert.ok(weighed.pinned, "the swivel circle holds a site without a freedom");
  
    // 2. Fixed: the turn fails exactly the site's waypoint.
    const fixed: IReading = read(asked, { type: "fixed" });
    assert.deepStrictEqual(fixed.evaluation.failing, [false, true, false], "a fixed site fails its waypoint on the turn");
    assert.ok(fixed.evaluation.worst.what.includes(
        `the hand turned ${TURNED.toFixed(2)}° off its site's attitude at 0.250 s`,
      ), "the fixed site's failure names the hand's turn");
    assert.ok(fixed.pinned === false, "the swivel circle refuses the fixed site's frame");
  
    // 3. A slab about the turned axis frees the turn.
    const slab: IReading = read(asked, { type: "slab", normal: axis });
    assert.deepStrictEqual(slab.evaluation.failing, [false, false, false], "a slab freeing the turn fails no waypoint");
    assert.ok(slab.pinned, "the swivel circle holds the slab");
  
    // 4. The turn is weighed in the objective with or without a freedom.
    const met: IReading = read(hand, undefined);
    const rise: number = HUMAN_ARM_TRAJECTORY_ROTATION * TURNED * TURNED;
    assert.ok(nclose(weighed.evaluation.objective - met.evaluation.objective, rise, 1e-3), "the objective weighs the turn without a freedom");
    assert.ok(nclose(fixed.evaluation.objective - met.evaluation.objective, rise, 1e-3), "the objective weighs the same turn on a fixed site");
  });

  
  /** One evaluation of the arm and its swivel circle's hold at the site. */
  interface IReading {
    /** The arm's evaluation over the three waypoints. */
    evaluation: IHumanArmTrajectoryModelEvaluation;
  
    /** Whether the swivel circle holds the site's frame at its waypoint. */
    pinned: boolean;
  }
});
