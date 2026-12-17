import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieMotionHumanArmGeometry, IAutoMovieMotionHumanBody, IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import { type IPlacedHumanArmColliders, preparePlacedHumanArmColliders } from "../../arm-shape/HumanArmShapes";
import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import type { IHumanArmPartnerFrame } from "../kinematics/IHumanArmPartnerFrame";
import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { prepareDeepest as humanArmTrajectoryPairsPrepareDeepest } from "../human-arm-trajectory-pairs/prepareDeepest";
import { HUMAN_ARM_EXCESS_CROSSING } from "../solver/HUMAN_ARM_EXCESS_CROSSING";
import { createHumanArmExcess } from "../solver/createHumanArmExcess";
import { prepareEmbedded } from "./prepareEmbedded";
import { prepareCrossing } from "./prepareCrossing";
import type { IEmbedded as IHumanArmTrajectoryOverlapEmbedded } from "./IEmbedded";

/**
 * The collinear signed gap uses the radius and absolute axial distance, then
 * applies the allowance and converts to millimetres. Even charging 32 binary64
 * rounding units for placement and the gap at a one-metre scale, the error is
 * at most this many millimetres.
 */
const GAP_ROUNDING_MM: number = 32 * 1000 * Number.EPSILON;

/**
 * Obstruction pairs retain one signed depth per directed part pair. The first
 * arm's two probes and two external corners give different depths into
 * axis-aligned spheres. A related part is omitted even when it overlaps.
 *
 * Crossing reads a different probe in each direction. It subtracts that
 * direction's rest and approach-grasp allowances from the depth, and excuses
 * the holding direction entirely once its grasp allowance is unbounded.
 *
 * The two corners of a modelled cluster share one solid clearance query
 * unless both have a declared rest, when only their exact corner gaps matter.
 */
describe("prepareCrossing", () => {
  test("a translated hand reuses local geometry without shifting an earlier contact", async () => {
    const body = await humanFixtureBody("m-average");
    const arm = fixture.setup(body, "right");
    const frame = fixture.frame(arm, 0, [0], 1 / 32);
    const r = 1 / 32;
    frame.colliders[0]!.shapes = [{
      ...fixture.sphere(r),
      kind: "hull",
      points: [fixture.point(-r), fixture.point(r), { x: 0, y: r, z: 0 }, { x: 0, y: 0, z: r }],
    }];
    const place = preparePlacedHumanArmColliders(frame);
    const rest = preparePlaceHumanArm(arm)(frame)(fixture.rest(arm));
    const start = place(rest);
    const finish = place({ ...rest, wrist: fixture.point(1 / 4) });
    const { fixedBounds } = fixture.context([arm], [[frame]], [0], true);
    for (const [colliders, x] of [[start, 0], [finish, 1 / 4], [start, 0]] as const) {
      const obstacle = colliders.shapes[0]!;
      const bounds = colliders.bounds(0);
      assert.equal(bounds.min.x, x - r);
      assert.equal(bounds.max.x, x + r);
      assert.deepEqual(fixedBounds.world(obstacle), bounds);
      assert.equal(fixedBounds.world(obstacle), fixedBounds.world(obstacle));
      assert.equal(colliders.bounds(0), bounds);
      const distance = colliders.boxDistance(0);
      assert.equal(distance, colliders.boxDistance(0));
      assert.equal(fixedBounds.distance(obstacle)(fixture.point(x)), distance(fixture.point(x)));
      assert.ok(distance(fixture.point(x)) <= 0);
      assert.ok(distance(fixture.point(x + 2 * r)) > 0);
    }
  });

  test("reverse clusters share one partition of the frame's solids", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "right");
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, 0, [0], 1 / 32);
    let partReads: number = 0;
    let pressureReads: number = 0;
    const parts = body.tangle.parts.slice(0, 32);
    frame.body = parts.map(({ bone }, part) => ({
      bone, part, point: fixture.point(2), corner: 0,
    }));
    frame.shapes = parts.map(({ bone }, part) => ({
      bone,
      get part(): number {
        ++partReads;
        return part;
      },
      get pressed(): undefined {
        ++pressureReads;
        return undefined;
      },
      pose: { position: fixture.point(2), rotation: AutoMovieCoreQuaternion.identity() },
      shape: fixture.sphere(1 / 32), radius: 1 / 32, centre: fixture.point(2),
    }));
    const context = fixture.context([setup], [[frame, frame]], [0, 1], true);
    const placed = preparePlaceHumanArm(setup)(frame)(fixture.rest(setup));
    const read = prepareEmbedded(context, 0, 1);
    assert.deepEqual(read(0)(placed), []);
    assert.deepEqual(read(1)(placed), []);
    assert.equal(partReads, parts.length);
    assert.equal(pressureReads, 0);
  });

  test("screens an unreachable hand shape once across a cluster of body corners", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const arm: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "right");
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(arm, 0, [0], 1 / 32);
    frame.body = [0, 1 / 128, 2 / 128, 3 / 128].map(
      (x: number, corner: number): IAutoMovieMotionHumanArmGeometry.IFrameBodyItem => ({
        point: fixture.point(x), part: 0, corner, bone: "hips",
      }),
    );
    const placed: IAutoMovieMotionHumanArmGeometry.IPlaced =
      preparePlaceHumanArm(arm)(frame)(fixture.rest(arm));
    const colliders: IPlacedHumanArmColliders = preparePlacedHumanArmColliders(frame)(placed);
    const near: IAutoMovieMotionHumanArmGeometry.IShape = colliders.shapes[0]!;
    let reads: number = 0;
    const far: IAutoMovieMotionHumanArmGeometry.IShape = {
      ...near,
      pose: { ...near.pose, position: fixture.point(1) },
      get centre(): IAutoMovieVector3 { ++reads; return fixture.point(1); },
    };
    const read: ReturnType<ReturnType<typeof prepareEmbedded>> =
      prepareEmbedded(fixture.context([arm], [[frame]], [0], true), 0)(0);
    assert.deepEqual(read(placed, undefined, { ...colliders, shapes: [far] }), []);
    assert.equal(reads, 1);
    const [hit] = read(placed, undefined, colliders);
    assert.equal(hit?.corner, 0);
    assert.ok(nclose(hit!.short, 1000 / 32, GAP_ROUNDING_MM));
  });

  test("only a surviving forward pair binds its pose and reuses the gap reader", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const arm: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "right");
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(arm, 0, [0], 1 / 32);
    let farPoses: number = 0;
    frame.shapes = [2, 1 / 128].map(
      (x: number): IAutoMovieMotionHumanArmGeometry.IShape => ({
        bone: "hips",
        part: 0,
        get pose() {
          if (x === 2) ++farPoses;
          return { position: fixture.point(x), rotation: AutoMovieCoreQuaternion.identity() };
        },
        shape: fixture.sphere(1 / 32),
        centre: fixture.point(x),
        radius: 1 / 32,
      }),
    );
    const context: IHumanArmTrajectoryModelContext = fixture.context([arm], [[frame]], [0], true);
    const placed: IAutoMovieMotionHumanArmGeometry.IPlaced =
      preparePlaceHumanArm(arm)(frame)(fixture.rest(arm));
    let bindings: number = 0;
    const read = humanArmTrajectoryPairsPrepareDeepest({
      ...context,
      gap: (shape) => {
        ++bindings;
        return context.gap(shape);
      },
    }, 0, 1)(0);
    const hits = read(placed);
    assert.deepEqual(read(placed), hits);
    assert.deepEqual(hits.map((hit) => hit.shape), [1]);
    assert.ok(nclose(hits[0]!.short, 1000 * (1 / 32 - 1 / 128), GAP_ROUNDING_MM));
    assert.equal(farPoses, 0);
    assert.equal(bindings, 1);
  });

  test("separated arms skip link placement but still report requested crossing margins", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const left = fixture.setup(body, "left");
    const right = fixture.setup(body, "right");
    const first = fixture.frame(left, 0, [0], 1 / 32);
    const second = fixture.frame(right, 1, [0], 1 / 32);
    const a = preparePlaceHumanArm(left)(first)(fixture.rest(left));
    const b = preparePlaceHumanArm(right)(second)(fixture.rest(right));
    const context = fixture.context([left, right], [[first], [second]], [0], true);
    const read = prepareCrossing({
      ...context,
      linksOf: () => () => assert.fail("separated arms need no link placements"),
    })(0);
    assert.deepEqual(read(a, b), []);
    const excess = createHumanArmExcess();
    assert.deepEqual(prepareCrossing(context)(0)(a, b, excess), []);
    assert.ok(nclose(
      excess.values[HUMAN_ARM_EXCESS_CROSSING]!,
      -1000 * (1 - 1 / 32),
      GAP_ROUNDING_MM,
    ));
  });

  test("a screened external pair never binds its convex geometry", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "right");
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, 0, [0], 1 / 32);
    let reads: number = 0;
    const shape = fixture.sphere(1 / 32);
    frame.shapes = [{
      bone: "fixture:ball", part: body.tangle.parts.length, external: true, rigid: true,
      pose: { position: fixture.point(2), rotation: AutoMovieCoreQuaternion.identity() },
      get shape(): typeof shape {
        ++reads;
        return shape;
      },
      radius: 1 / 32, centre: fixture.point(2),
    }];
    const context = fixture.context([setup], [[frame]], [0], true);
    const placed = preparePlaceHumanArm(setup)(frame)(fixture.rest(setup));
    reads = 0; // Exclude the fixture's forward distance readers.
    const read = prepareEmbedded(context, 0)(0);
    assert.deepEqual(read(placed), []);
    assert.equal(reads, 0);
  });

  test("external contacts retain the moving witness and its separation direction", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "right");
    for (const sign of [-1, 1]) {
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
        fixture.frame(setup, sign * 3 / 64, [0], 1 / 32);
      frame.shapes = [{
        bone: "fixture:ball", part: body.tangle.parts.length, external: true, rigid: true,
        pose: { position: fixture.point(0), rotation: AutoMovieCoreQuaternion.identity() },
        shape: fixture.sphere(1 / 32), radius: 1 / 32, centre: fixture.point(0),
      }];
      const context = fixture.context([setup], [[frame]], [0], true);
      const placed = preparePlaceHumanArm(setup)(frame)(fixture.rest(setup));
      const [hit] = prepareEmbedded(context, 0)(0)(placed);
      assert.ok(hit?.direction);
      // The fixed sphere ends at 2/64. The hand begins at 1/64.
      assert.ok(nclose(hit.point.x, sign / 64, 1e-12));
      assert.ok(nclose(hit.direction.x, sign, 1e-12));
    }
  });

  test("a partner's face between the probes is read as a solid", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "right");
    const part: number = body.tangle.parts.length;
    // The hand's one probe stands 1/64 m off the face at 1/32 m, while the
    // hand's sphere sinks 1/64 m into it.
    const frame: IHumanArmPartnerFrame = fixture.frame(setup, 3 / 64, [0], 1 / 32);
    const box: Extract<IAutoMoviePhysicalShape, { kind: "box" }> = {
      ...fixture.sphere(0),
      kind: "box",
      halfExtents: { x: 1 / 32, y: 1 / 4, z: 1 / 4 },
    };
    frame.shapes = [{
      bone: "chest", part,
      pose: { position: fixture.point(0), rotation: AutoMovieCoreQuaternion.identity() },
      shape: box, radius: Math.hypot(1 / 32, 1 / 4, 1 / 4), centre: fixture.point(0),
    }];
    const placed = preparePlaceHumanArm(setup)(frame)(fixture.rest(setup));
    const context = fixture.context([setup], [[frame]], [0], true);
    const [probe] = humanArmTrajectoryPairsPrepareDeepest(context, 0)(0)(placed);
    assert.ok(nclose(probe!.short, -1000 / 64, GAP_ROUNDING_MM));
    const [hit] = prepareEmbedded(context, 0)(0)(placed);
    assert.equal(hit?.bone, "chest");
    assert.ok(nclose(hit.short, 1000 * (1 / 64 - HUMAN_ARM_TRAJECTORY_DEPTH), 1e-6));
    assert.ok(nclose(hit.direction!.x, 1, 1e-9));

    // A displayed pair that must not compress keeps the whole depth.
    frame.uncompressed = new Map([[part, new Set([setup.bones.hand])]]);
    const [strict] = prepareEmbedded(context, 0)(0)(placed);
    assert.ok(nclose(strict!.short, 1000 / 64, 1e-6));
  });

  test("keeps one signed depth per directed pair, less each direction's allowances", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const left: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(
      body,
      "left",
    );
    const right: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(
      body,
      "right",
    );
    // An own-body part keeps its corners apart from its solid reference.
    const external: number = body.tangle.parts.findIndex(
      (part) => part.bone === "hips",
    );
    const first: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
      left,
      0,
      [3 / 128, 1 / 128],
      1 / 32,
    );
    const related: number = body.tangle.parts.findIndex(
      (part) => part.bone === "leftLowerArm",
    );
    first.related[fixture.hand(left)] = [];
    first.related[fixture.hand(left)]![related] = true;
    first.shapes = [
      {
        bone: "fixture:external",
        part: external,
        pose: {
          position: fixture.point(0),
          rotation: AutoMovieCoreQuaternion.identity(),
        },
        shape: fixture.sphere(1 / 32),
        centre: fixture.point(0),
        radius: 1 / 32,
      },
      {
        bone: "leftLowerArm",
        part: related,
        pose: {
          position: fixture.point(0),
          rotation: AutoMovieCoreQuaternion.identity(),
        },
        shape: fixture.sphere(1 / 32),
        centre: fixture.point(0),
        radius: 1 / 32,
      },
    ];
    first.body = [
      {
        point: fixture.point(-3 / 128),
        part: external,
        corner: 0,
        bone: "fixture:external",
      },
      {
        point: fixture.point(-1 / 128),
        part: external,
        corner: 1,
        bone: "fixture:external",
      },
    ];
    const placed: IAutoMovieMotionHumanArmGeometry.IPlaced = preparePlaceHumanArm(
      left,
    )(first)(fixture.rest(left));
    const context: IHumanArmTrajectoryModelContext = {
      ...fixture.context([left], [[first]], [0], true),
      allowed: () => -1 / 128,
      inside: () => -1 / 256,
      rested: (_a, _k, _probe, bone) => bone === "fixture:external",
      lying: (_a, _k, segment, bone) =>
        segment === "hand" && bone === "fixture:external",
    };
  
    const forward = [
      ...humanArmTrajectoryPairsPrepareDeepest(context, 0)(0)(placed),
    ];
    assert.deepStrictEqual(forward.map(({ probe, shape, rested }) => ({ probe, shape, rested })), [{ probe: 9, shape: 0, rested: true }], "one forward pair, with the related part suppressed");
    assert.ok(nclose(
        forward[0]!.short,
        1000 * (1 / 32 - 1 / 128 - 1 / 128),
        GAP_ROUNDING_MM,
      ), "forward probe's allowed depth");
  
    const reverse = [
      ...prepareEmbedded(context, 0)(0)(placed),
    ];
    assert.deepStrictEqual(reverse.map(({ corner, index, owner, bone, shape, rested }) => ({
        corner,
        index,
        owner,
        bone,
        armBone: shape.bone,
        rested,
      })), [
        {
          corner: 1,
          index: 0,
          owner: "hand",
          bone: "fixture:external",
          armBone: "leftHand",
          rested: true,
        },
      ], "one reverse pair, with the deepest external corner");
    assert.ok(nclose(
        reverse[0]!.short,
        1000 * (1 / 32 - 1 / 128 - 1 / 256),
        GAP_ROUNDING_MM,
      ), "reverse corner's separate allowed depth");
    readClusterCertificate(left, related);
  
    const second: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
      right,
      1 / 64,
      [1 / 128],
      1 / 32,
    );
    const partner: IAutoMovieMotionHumanArmGeometry.IPlaced =
      preparePlaceHumanArm(right)(second)(fixture.rest(right));
    const crossing: IHumanArmTrajectoryModelContext = {
      ...fixture.context([left, right], [[first], [second]], [0], true),
      between: (a) => (a === 0 ? -1 / 256 : 0),
      grasped: (a, _k, own, other, index) =>
        a === 0 && own === "hand" && other === "hand" && index === 0
          ? 1 / 256
          : undefined,
      rested: (a, _k, _probe, bone) => a === 0 && bone === "rightHand",
    };
    const directions = [
      ...prepareCrossing(crossing)(0)(placed, partner),
    ];
    assert.deepStrictEqual(directions.map(({ a, probe, bone, owner, rested }) => ({
        a,
        probe,
        bone,
        owner,
        rested,
      })), [
        { a: 0, probe: 8, bone: "rightHand", owner: "hand", rested: true },
        { a: 1, probe: 8, bone: "leftHand", owner: "hand", rested: false },
      ], "both crossing directions identify their opposite collider");
    assert.ok(nclose(
        directions[0]!.short,
        1000 * (1 / 32 - 1 / 128 - 2 / 256),
        GAP_ROUNDING_MM,
      ), "one crossing keeps both allowances");
    assert.ok(nclose(directions[1]!.short, 1000 * (1 / 32 - 3 / 128), GAP_ROUNDING_MM), "the opposite crossing keeps the whole depth");
    const held = prepareCrossing({
      ...crossing,
      grasped: (a) => (a === 0 ? 0 : undefined),
    })(0)(placed, partner);
    assert.ok(held.some(({ a, short }) => a === 0 && short > 0), "a grasp without a fitted depth still reports penetration");
  });
});

function readClusterCertificate(
  arm: IAutoMovieMotionHumanArmGeometry.ISetup,
  part: number,
): void {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
    arm,
    0,
    [0],
    1 / 32,
  );
  const bone: IAutoMovieMotionHumanArmGeometry.Segment =
    arm.body.tangle.parts[part]!.bone;
  const centre: IAutoMovieVector3 = fixture.point(0);
  const distant: IAutoMovieVector3 = fixture.point(1 / 4);
  frame.shapes = [
    {
      bone,
      part,
      pose: {
        position: centre,
        rotation: AutoMovieCoreQuaternion.identity(),
      },
      shape: fixture.sphere(1 / 64),
      centre,
      radius: 1 / 64,
    },
    {
      bone,
      part,
      pose: { position: distant, rotation: AutoMovieCoreQuaternion.identity() },
      shape: fixture.sphere(1 / 64),
      centre: distant,
      radius: 1 / 64,
    },
  ];
  frame.body = [-1 / 64, 1 / 64].map(
    (x: number, corner: number): IAutoMovieMotionHumanArmGeometry.IFrameBodyItem => ({
      point: fixture.point(x),
      part,
      corner,
      bone,
    }),
  );
  const placed: IAutoMovieMotionHumanArmGeometry.IPlaced = preparePlaceHumanArm(
    arm,
  )(frame)(fixture.rest(arm));
  const colliders: IPlacedHumanArmColliders =
    preparePlacedHumanArmColliders(frame)(placed);
  const context: IHumanArmTrajectoryModelContext = fixture.context(
    [arm],
    [[frame]],
    [0],
    true,
  );
  let solids: number = 0;
  const reads: IPlacedHumanArmColliders = {
    ...colliders,
    solid: (index: number): ReturnType<typeof colliders.solid> => {
      ++solids;
      return colliders.solid(index);
    },
  };
  for (const rest of [true, false]) {
    solids = 0;
    const pairs: IHumanArmTrajectoryOverlapEmbedded[] =
      prepareEmbedded(
        {
          ...context,
          lying: (): boolean => rest,
          fixedSolid: (shape) => shape.centre === distant
            ? () => assert.fail("the first solid already prevented a clearance certificate")
            : context.fixedSolid(shape),
        },
        0,
        0,
      )(0)(placed, undefined, reads);
    assert.deepStrictEqual(solids, rest ? 0 : 1, "cluster solid reads");
    assert.deepStrictEqual(pairs.map(({ corner, rested }) => [corner, rested]), [[0, rest]], "the first of the equally deep corners retains the pair");
    assert.ok(nclose(pairs[0]!.short, 1000 / 64, GAP_ROUNDING_MM), "the cluster keeps its signed corner depth");
  }
}
