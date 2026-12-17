import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../primitives/human/body/AutoMovieMotionHumanBody";
import { m1 } from "../../executable/population/human-parameters/internal/m1";
import { m2 } from "../../executable/population/human-parameters/internal/m2";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { WIDENED } from "../pickup/pick-up-grasp/WIDENED";
import { prepareHumanGripBones } from "../pickup/prepareHumanGripBones";
import { preparePickUpDigitTrajectory } from "../pickup/preparePickUpDigitTrajectory";
import { preparePickUpSearch } from "../pickup/preparePickUpSearch";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { MOTION_HUMAN_PEOPLE } from "../test/people/MOTION_HUMAN_PEOPLE";
import { entered } from "../whole-body-reach/human-reach-stance/entered";
import { prepareHumanGraspTargetModel } from "./prepareHumanGraspTargetModel";
import { prepareCloseHumanGrip } from "./prepareCloseHumanGrip";
import { prepareHumanGraspHand } from "./prepareHumanGraspHand";

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/** The digits a power grip closes, in closing order. */
const POWER: readonly IAutoMovieMotionHumanGrip.Digit[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
  "Thumb",
];

/**
 * The curl's bracket on a joint's contact, degrees (`ROM_TOLERANCE`): a joint
 * within it of its flexion range's end has curled to that end.
 */
const RANGE_END: number = 0.01;

/**
 * The most a digit the curl stopped on an object can still lie off it,
 * metres: the bracket's arc on a phalanx at most 0.1 m from its joint.
 */
const CONTACT: number = ((RANGE_END * Math.PI) / 180) * 0.1;

/** A length in millimetres, for a failure's message. */
const mm = (metres: number): string => `${(1000 * metres).toFixed(2)} mm`;

/** A body whose pose resolution reads are counted, its readers left native. */
function countedReads(body: IAutoMovieMotionHumanBody): {
  body: IAutoMovieMotionHumanBody;
  reads: () => number;
} {
  let reads: number = 0;
  const resolution: IAutoMovieSkeletonPoseResolution.IRig = body.poseResolution;
  return {
    body: {
      ...body,
      get poseResolution(): IAutoMovieSkeletonPoseResolution.IRig {
        ++reads;
        return resolution;
      },
    },
    reads: () => reads,
  };
}

/** A body whose replaced resolution counts every requested-pose read. */
function replacedReader(body: IAutoMovieMotionHumanBody): {
  body: IAutoMovieMotionHumanBody;
  maps: () => number;
  phalanges: () => number;
} {
  let maps: number = 0;
  let phalanges: number = 0;
  const native: IAutoMovieSkeletonPoseResolution.IRig = body.poseResolution;
  return {
    body: {
      ...body,
      poseResolution: {
        ...native,
        prepareBones: (bones) => {
          const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
            native.prepareBones(bones);
          return {
            ...demand,
            map: (pose: IAutoMoviePose) => {
              ++maps;
              // The two-bone knuckle probes are counted separately below.
              if (bones.length >= 3) phalanges += bones.length;
              return demand.map(pose);
            },
          };
        },
      },
    },
    maps: () => maps,
    phalanges: () => phalanges,
  };
}

/** The rest wrist and a bar of a radius laid across its palm, in the world. */
function bar(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  radius: number,
): {
  wrist: IAutoMovieMotionHumanHand.IWrist;
  colliders: IAutoMovieCurlChainUntilContact.ICollider[];
} {
  const bone = `${side}Hand` as const;
  const rest: IAutoMovieResolvedBone = preparePoseBones(body, [bone])({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  })[AutoMovieCoreBoneIndex[bone]]!;
  const palm: IAutoMovieMotionHumanHand.IFrame = prepareOffset(
    body,
    side,
    "palm",
    "flat",
  )();
  const turn = (v: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieCoreQuaternion.rotateVector(rest.worldRotation, v);
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(turn(palm.normal));
  // The bar lies on the palm across the fingers, square to their direction.
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.cross(normal, turn(palm.forward)),
  );
  const pivot: IAutoMovieVector3 = AutoMovieCoreVector3.cross(Y, axis);
  const degrees: number =
    (Math.acos(Math.min(1, AutoMovieCoreVector3.dot(Y, axis))) * 180) / Math.PI;
  return {
    wrist: { point: rest.worldPosition, rotation: rest.worldRotation },
    colliders: [
      {
        shape: {
          kind: "capsule",
          id: "bar",
          material: "steel",
          radius,
          halfLength: 0.1,
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        frame: {
          position: AutoMovieCoreVector3.addScaled(
            AutoMovieCoreVector3.add(rest.worldPosition, turn(palm.point)),
            normal,
            radius,
          ),
          rotation: AutoMovieCoreQuaternion.prepareAxisAngle(
            AutoMovieCoreVector3.normalize(pivot),
          )(degrees),
        },
      },
    ],
  };
}

/** A ball's collider at a centre, in the world. */
function sphere(
  centre: IAutoMovieVector3,
  radius: number,
): IAutoMovieCurlChainUntilContact.ICollider {
  return {
    shape: {
      kind: "sphere",
      id: "ball",
      material: "leather",
      radius,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    },
    frame: { position: centre, rotation: IDENTITY },
  };
}

/** A point carried from the world into the rest hand's frame, as a grasp is. */
function carry(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  wrist: IAutoMovieMotionHumanHand.IWrist,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const hand = `${side}Hand` as const;
  const rest: IAutoMovieResolvedBone = preparePoseBones(body, [hand])({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  })[AutoMovieCoreBoneIndex[hand]]!;
  return AutoMovieCoreVector3.add(
    rest.worldPosition,
    AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.multiply(
        rest.worldRotation,
        AutoMovieCoreQuaternion.inverse(wrist.rotation),
      ),
      AutoMovieCoreVector3.subtract(point, wrist.point),
    ),
  );
}

/** A point carried from the rest hand's frame back into the world (`carry`'s inverse). */
function uncarry(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  wrist: IAutoMovieMotionHumanHand.IWrist,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const hand = `${side}Hand` as const;
  const rest: IAutoMovieResolvedBone = preparePoseBones(body, [hand])({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  })[AutoMovieCoreBoneIndex[hand]]!;
  return AutoMovieCoreVector3.add(
    wrist.point,
    AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.multiply(
        wrist.rotation,
        AutoMovieCoreQuaternion.inverse(rest.worldRotation),
      ),
      AutoMovieCoreVector3.subtract(point, rest.worldPosition),
    ),
  );
}

/** One digit's measured place against a ball or a bar. */
interface IMeasured {
  /** The signed gap to the solid, metres. */
  gap: number;

  /** The least height of the digit's skin above the world's floor, metres. */
  height: number;
}

/**
 * Each power digit's gap to a ball or bar, read on the body profile's own
 * phalanx capsules (the distance between cores, less both radii) at
 * the closed angles, the solid carried into the rest hand's frame, and its
 * least height above the floor (`y = 0`), each capsule's lower end carried
 * back into the world, less its radius.
 */
function measured(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  wrist: IAutoMovieMotionHumanHand.IWrist,
  centre: IAutoMovieVector3,
  radius: number,
  joints: IAutoMovieMotionHumanPosture["joints"],
  end: IAutoMovieVector3 = centre,
): Record<IAutoMovieMotionHumanGrip.Digit, IMeasured> {
  const bonesOf = prepareHumanGripBones(side);
  const at: IAutoMovieVector3 = carry(body, side, wrist, centre);
  const to = end === centre ? at : carry(body, side, wrist, end);
  const posed = preparePoseBones(
    body,
    POWER.flatMap((digit) => bonesOf(digit)),
  )({
    skeleton: body.skeleton.id,
    root: null,
    joints: (
      Object.entries(joints) as [AutoMovieHumanoidBone, readonly [number, number, number]][]
    ).map(([bone, [flexion, abduction, twist]]) => ({ bone, flexion, abduction, twist })),
  });
  const place = (bone: AutoMovieHumanoidBone): IMeasured => {
    const placed: IAutoMovieResolvedBone = posed[AutoMovieCoreBoneIndex[bone]]!;
    const shape = body.profile.segments
      .find((segment) => segment.bone === bone)!
      .shapes.find((candidate) => candidate.kind === "capsule")!;
    if (shape.kind !== "capsule") throw new Error(`${bone} declares no capsule`);
    const middle: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      placed.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(placed.worldRotation, shape.transform.position),
    );
    const half: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.multiply(placed.worldRotation, shape.transform.rotation),
      { x: 0, y: shape.halfLength, z: 0 },
    );
    const a: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(middle, half);
    const b: IAutoMovieVector3 = AutoMovieCoreVector3.add(middle, half);
    return {
      gap:
        AutoMovieCoreMath.closestPointsBetweenSegments(a, b, at, to).distance -
        radius -
        shape.radius,
      height:
        Math.min(uncarry(body, side, wrist, a).y, uncarry(body, side, wrist, b).y) -
        shape.radius,
    };
  };
  return Object.fromEntries(
    POWER.map((digit) => {
      const places: IMeasured[] = bonesOf(digit).map(place);
      return [
        digit,
        {
          gap: Math.min(...places.map((one) => one.gap)),
          height: Math.min(...places.map((one) => one.height)),
        },
      ];
    }),
  ) as Record<IAutoMovieMotionHumanGrip.Digit, IMeasured>;
}

/**
 * How far a ball's centre lies off the plane a finger flexes in, metres, with
 * the knuckle's abduction and twist as closed: the plane through the knuckle
 * square to its flexion axis, the axis of the circle the finger's direction
 * runs on through no flexion, 45 and 90 degrees, read on the posed bones.
 */
function offPlane(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  joints: IAutoMovieMotionHumanPosture["joints"],
  at: IAutoMovieVector3,
  finger: IAutoMovieMotionHumanGrip.Digit,
): number {
  const [proximal, intermediate] = prepareHumanGripBones(side)(finger) as [
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone,
  ];
  const read = preparePoseBones(body, [proximal, intermediate]);
  const [, abduction, twist] = joints[proximal] ?? [0, 0, 0];
  const direction = (flexion: number): IAutoMovieVector3 => {
    const placed = read({
      skeleton: body.skeleton.id,
      root: null,
      joints: [{ bone: proximal, flexion, abduction, twist }],
    });
    return AutoMovieCoreVector3.subtract(
      placed[AutoMovieCoreBoneIndex[intermediate]]!.worldPosition,
      placed[AutoMovieCoreBoneIndex[proximal]]!.worldPosition,
    );
  };
  const knuckle: IAutoMovieVector3 = read({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  })[AutoMovieCoreBoneIndex[proximal]]!.worldPosition;
  const [straight, half, bent] = [0, 45, 90].map(direction) as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.cross(
      AutoMovieCoreVector3.subtract(half, straight),
      AutoMovieCoreVector3.subtract(bent, half),
    ),
  );
  return Math.abs(
    AutoMovieCoreVector3.dot(normal, AutoMovieCoreVector3.subtract(at, knuckle)),
  );
}

describe("prepareCloseHumanGrip", () => {
  const canonical = AutoMovieHumanCanonicalBody.prepare(m1, {
    id: "m1-power-bar",
    mass: 75,
  });
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
  );
  const radii: readonly number[] = [0.012, 0.016, 0.02];

  for (const side of ["left", "right"] as const) {
    test(`opposes the ${side} thumb to a thin handle unless its start is prescribed`, () => {
      const stock = AutoMovieHumanCanonicalBody.prepare(m2, { id: "thin-grip", mass: 75 });
      const hand = AutoMovieMotionHumanBody.create(stock.skeleton, stock.profile);
      const close = prepareCloseHumanGrip(hand, side, "power");
      const { wrist, colliders } = bar(hand, side, 0.006);
      const { shape, frame } = colliders[0]!;
      assert.ok(shape.kind === "capsule");
      const half = AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
        x: 0, y: shape.halfLength, z: 0,
      });
      const gap = (joints: IAutoMovieMotionHumanPosture["joints"]) =>
        measured(hand, side, wrist, AutoMovieCoreVector3.subtract(frame.position, half),
          shape.radius, joints, AutoMovieCoreVector3.add(frame.position, half));
      const base = `${side}ThumbMetacarpal` as const;
      const prescribed = close(wrist, colliders, { [base]: [0, 0, 0] });
      assert.ok(gap(prescribed.joints).Thumb.gap > CONTACT);
      const opposed = close(wrist, colliders);
      const placed = gap(opposed.joints);
      assert.ok(Math.abs(placed.Thumb.gap) <= CONTACT, mm(placed.Thumb.gap));
      assert.ok(POWER.every((digit) => placed[digit].gap >= -CONTACT));
      assert.ok(POWER.some((digit) => digit !== "Thumb" && placed[digit].gap <= CONTACT));
      assert.deepEqual(close(wrist, colliders, { [base]: [0, 0, 0] }), prescribed);
    });

    test(`binds each ${side} knuckle once and wraps every bar and ball without pose reads`, () => {
      const counted = countedReads(body);
      const close = prepareCloseHumanGrip(counted.body, side, "power");
      const bars = radii.map((radius: number) => bar(body, side, radius));
      // A ball laid on the palm where the thickest bar lies: the palm cups it.
      const held = bars[2]!;
      const ball = {
        wrist: held.wrist,
        colliders: [sphere(held.colliders[0]!.frame.position, radii[2]!)],
      };
      // The first bar binds the four knuckles: one resolution read each, and
      // no posed reader is prepared for the probes.
      const unbound: number = counted.reads();
      const first: IAutoMovieMotionHumanGrip.ICloseResult = close(
        bars[0]!.wrist,
        bars[0]!.colliders,
      );
      const prepared: number = counted.reads();
      assert.equal(prepared - unbound, 4);
      const results: IAutoMovieMotionHumanGrip.ICloseResult[] = [];
      // Repeated, reversed and interleaved wraps, the ball's spread among
      // them on the same knuckles, read no further pose.
      for (const at of [0, 1, 3, 2, 2, 1, 3, 0, 1, 0, 2, 3]) {
        const { wrist, colliders } = at === 3 ? ball : bars[at]!;
        results[at] = close(wrist, colliders);
      }
      assert.equal(counted.reads(), prepared);
      assert.deepEqual(results[0], first);

      // A replaced reader takes the posed fallback, and the same closure bit
      // for bit: two requested-pose reads per wrapping finger on a bar, and
      // five on a ball, whose knuckle axes the finger's direction at three
      // abductions and three flexions gives.
      const replaced = replacedReader(body);
      const fallback = prepareCloseHumanGrip(replaced.body, side, "power");
      // The first wrap also prepares the bar start's lazy readers once.
      fallback(bars[0]!.wrist, bars[0]!.colliders);
      // Each digit's curl and gap read the pose once whether or not a bar is
      // wrapped or a ball cupped.
      const unwrapped: number = replaced.maps();
      fallback(bars[0]!.wrist, []);
      const curls: number = replaced.maps() - unwrapped;
      [...bars, ball].forEach(({ wrist, colliders }, at: number) => {
        const before: number = replaced.maps();
        const from: number = replaced.phalanges();
        assert.deepEqual(fallback(wrist, colliders), results[at]);
        assert.equal(replaced.maps() - before - curls, (at === 3 ? 5 : 2) * 4);
        assert.equal(replaced.phalanges() - from, POWER.length * 3);
      });
    });
  }

  test("places fixed fingers once when projecting onto an unreachable ball", () => {
    const { wrist } = bar(body, "right", 0.016);
    const native: IAutoMovieSkeletonPoseResolution.IRig = body.poseResolution;
    let moving: number = 0;
    let fixed: number = 0;
    const counted: IAutoMovieMotionHumanBody = {
      ...body,
      poseResolution: {
        ...native,
        prepareTuples: (names) => {
          const bind = native.prepareTuples(names);
          return (joints) => {
            const read = bind(joints);
            return (pose) => {
              if (names?.includes("rightMiddleProximal")) ++fixed;
              if (names?.includes("rightIndexProximal")) ++moving;
              return read(pose);
            };
          };
        },
      },
    };
    const model = preparePickUpDigitTrajectory(
      counted,
      "right",
      sphere(AutoMovieCoreVector3.addScaled(wrist.point, Y, 1), 0.02),
    );
    const before: number = fixed;
    assert.equal(model.close(wrist, {}, 0.08), undefined);
    assert.ok(moving > 1);
    assert.equal(fixed - before, 1);
  });

  test("starts a grip without a bar from the given angles", () => {
    const counted = countedReads(body);
    const close = prepareCloseHumanGrip(counted.body, "left", "power");
    const prepared: number = counted.reads();
    const { wrist } = bar(body, "left", 0.016);
    close(wrist, []);
    close(wrist, []);
    // No bar lies on the palm, so no knuckle is ever bound.
    assert.equal(counted.reads(), prepared);
  });

  test("a power grip on a pull loop starts no digit deeper than the shoe's own parts", () => {
    // The stage shoe's eight parts in its own frame (sole, uppers, toe and
    // heel walls, the stays and the 26 mm pull bar 4 mm behind the heel
    // wall), placed as the wardrobe scene's take 2 places it, and the left
    // wrist its power grip on the pull takes there. The heel wall is a slab
    // beside the pull, not one held against the palm, so it puts no stop in
    // the fingers' path around the pull.
    const turn = (x: number, z: number, w: number) =>
      AutoMovieCoreQuaternion.normalize({ x, y: 0, z, w });
    const at = (x: number, y: number, z: number, rotation = turn(0, 0, 1)) => ({
      position: { x, y, z },
      rotation,
    });
    const box = (id: string, half: IAutoMovieVector3, transform: ReturnType<typeof at>) =>
      ({ kind: "box", id, material: "leather", transform, halfExtents: half }) as const;
    const rod = (id: string, radius: number, halfLength: number, transform: ReturnType<typeof at>) =>
      ({ kind: "capsule", id, material: "leather", transform, radius, halfLength }) as const;
    const stay = turn(-0.12155, 0, 0.99259);
    const shapes = [
      box("sole", { x: 0.0735, y: 0.006, z: 0.182 }, at(0, 0.006, 0)),
      box("left-upper", { x: 0.006, y: 0.0225, z: 0.182 }, at(0.0675, 0.0345, 0)),
      box("right-upper", { x: 0.006, y: 0.0225, z: 0.182 }, at(-0.0675, 0.0345, 0)),
      box("toe", { x: 0.0615, y: 0.0225, z: 0.006 }, at(0, 0.0345, 0.176)),
      box("heel", { x: 0.0615, y: 0.0225, z: 0.006 }, at(0, 0.0345, -0.176)),
      rod("left-pull-stay", 0.006, 0.04166, at(0.03, 0.08075, -0.1875, stay)),
      rod("right-pull-stay", 0.006, 0.04166, at(-0.03, 0.08075, -0.1875, stay)),
      rod("pull", 0.013, 0.017, at(0, 0.127, -0.199, turn(0, -0.70711, 0.70711))),
    ];
    const prop = at(0.43, 0.73, 0.25);
    const colliders: IAutoMovieCurlChainUntilContact.ICollider[] = shapes.map((shape) => ({
      shape,
      frame: prop,
    }));
    const wrist: IAutoMovieMotionHumanHand.IWrist = {
      point: { x: 0.43, y: 0.91386, z: 0.04859 },
      rotation: AutoMovieCoreQuaternion.normalize({
        x: -0.2706,
        y: 0.65328,
        z: 0.2706,
        w: -0.65328,
      }),
    };
    const { gaps } = prepareCloseHumanGrip(body, "left", "power")(wrist, colliders);
    // A digit can start inside a part by no more than the part's own half
    // thickness, the pull's 13 mm radius the thickest of them.
    for (const [digit, gap] of Object.entries(gaps))
      assert.ok((gap ?? 0) >= -0.013, `${digit} starts ${(-1000 * gap!).toFixed(1)} mm inside`);
  });

  test("a digit that starts inside the object reads how deep it lies, signed", () => {
    // A 10 mm ball centred on the rest middle finger's proximal phalanx, far
    // from the palm: the finger starts inside it and every other digit clear.
    const { wrist } = bar(body, "right", 0.016);
    const [proximal, intermediate] = prepareHumanGripBones("right")("Middle") as [
      AutoMovieHumanoidBone,
      AutoMovieHumanoidBone,
    ];
    const rest = preparePoseBones(body, [proximal, intermediate])({
      skeleton: body.skeleton.id,
      root: null,
      joints: [],
    });
    const inside: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.add(
        rest[AutoMovieCoreBoneIndex[proximal]]!.worldPosition,
        rest[AutoMovieCoreBoneIndex[intermediate]]!.worldPosition,
      ),
      0.5,
    );
    const { joints, gaps } = prepareCloseHumanGrip(body, "right", "power")(wrist, [
      sphere(inside, 0.01),
    ]);
    const ball = measured(body, "right", wrist, inside, 0.01, joints);
    for (const digit of POWER)
      assert.ok(
        Math.abs(gaps[digit]! - ball[digit].gap) < 1e-9,
        `${digit} reads ${(1000 * gaps[digit]!).toFixed(2)} mm, lies ${(1000 * ball[digit].gap).toFixed(2)} mm off the ball`,
      );
    assert.ok(gaps.Middle! < 0, `the middle finger reads ${(1000 * gaps.Middle!).toFixed(2)} mm`);
  });
});

/**
 * A baseball picked up from the floor by the right hand, as the at-bat
 * scene's pitcher takes it: the ball 9 to 9 1/4 inches round (Official
 * Baseball Rules 3.01), 73.6 mm across, its centre a radius above the floor,
 * and the open palm laid on its top (`prepareHumanGraspHand`'s flat form).
 */
describe("prepareCloseHumanGrip on a ball", () => {
  const radius: number = 0.0368;
  const centre: IAutoMovieVector3 = { x: 0.22, y: radius, z: 5.8 };
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const people = [
    ...Object.entries(MOTION_HUMAN_PEOPLE).map(
      ([name, { params, mass }]) => [name, params, mass] as const,
    ),
    ["m2", m2, 85],
  ] as const;
  for (const [name, params, mass] of people) {
    const prepared = AutoMovieHumanCanonicalBody.prepare(params, { id: `${name}-ball`, mass });
    const person: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
      prepared.skeleton,
      prepared.profile,
    );
    const wrist: IAutoMovieMotionHumanHand.IWrist = prepareHumanGraspHand(person, "right", "flat")({
      point: centre,
      approach: down,
      axis: { x: 1, y: 0, z: 0 },
      width: 2 * radius,
    });
    const close = prepareCloseHumanGrip(person, "right", "power");
    const fingers = ["Index", "Middle", "Ring", "Little"] as const;
    const knuckles = fingers.map((finger) => prepareHumanGripBones("right")(finger)[0]!);
    const spread = (bone: AutoMovieHumanoidBone): { min: number; max: number } =>
      AutoMovieCoreKinematics.getConstraint(
        bone,
        person.bones[AutoMovieCoreBoneIndex[bone]]?.constraint ?? null,
      )!.abduction!;

    /** Distance along the approach from the flat bearing plane to the sphere. */
    const standOff = (laid: IAutoMovieMotionHumanHand.IWrist): number =>
      AutoMovieCoreVector3.distance(
        AutoMovieCoreVector3.add(
          laid.point,
          AutoMovieCoreQuaternion.rotateVector(
            laid.rotation,
            prepareOffset(person, "right", "palm", "flat")().point,
          ),
        ),
        centre,
      ) - radius;
    // A curved object can enter the hollow ahead of the palm's heel plane.
    // Check the displayed solid itself in world space at the solved wrist.
    const palm = person.colliders.segments.find((part) => part.bone === "rightHand")!;
    function palmGap(laid: IAutoMovieMotionHumanHand.IWrist): number {
      const frame = AutoMovieCoreRigidTransform.prepareCompose({
        position: laid.point, rotation: laid.rotation,
      })({ position: palm.offset, rotation: palm.rotation });
      return Math.min(...palm.shapes.map((shape) =>
        AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape)(frame)(centre, centre),
      )) - radius;
    }
    /** Whether every joint of a digit has curled to its flexion range's end. */
    const ended = (
      digit: IAutoMovieMotionHumanGrip.Digit,
      joints: IAutoMovieMotionHumanPosture["joints"],
    ): boolean =>
      prepareHumanGripBones("right")(digit).every((bone) => {
        const flexion = AutoMovieCoreKinematics.getConstraint(
          bone,
          person.bones[AutoMovieCoreBoneIndex[bone]]?.constraint ?? null,
        )?.flexion;
        return (
          flexion !== null &&
          flexion !== undefined &&
          (joints[bone]?.[0] ?? 0) >= flexion.max - RANGE_END
        );
      });
    /** Each digit's reading, place and cause, for a failure's message. */
    const table = (
      laid: IAutoMovieMotionHumanHand.IWrist,
      closed: IAutoMovieMotionHumanGrip.ICloseResult,
      ball: Record<IAutoMovieMotionHumanGrip.Digit, IMeasured>,
    ): string =>
      [
        `the palm stands ${mm(palmGap(laid))} off the ball`,
        ...POWER.map(
          (digit) =>
            `${digit} reads ${mm(closed.gaps[digit]!)}, lies ${mm(ball[digit].gap)} off the ball and ${mm(ball[digit].height)} above the floor, ${ended(digit, closed.joints) ? "at" : "short of"} its range's end`,
        ),
      ].join("; ");

    test(`${name}'s pickup seats all five digits on the ball before lifting`, () => {
      const ball = sphere(centre, radius);
      const prop: IAutoMovieMotionHumanProp = {
        subject: "ball",
        frame: ball.frame,
        shapes: [ball.shape],
        points: {},
        affordances: [{
          id: "grip", kind: "handle", grip: "power", extent: null,
          frame: AutoMovieCoreTransform.of(ball.shape.transform.position, IDENTITY),
          aperture: 2 * radius,
        }],
      };
      const context = motionActionContext<IAutoMovieMotionHumanPickUp.IParams>(
        person, { prop: "ball", handle: "grip", hand: "right" }, { props: [prop] },
      );
      const target = requireMotionValue(prepareHumanGraspTargetModel(prop, "grip")).at(prop.frame);
      const search = requireMotionValue(preparePickUpSearch(context, "right", 0.1, target));
      const goal = search(entered(context.entry.posture)).chosen.wrist;
      const fingers = close(goal, [ball]);
      const model = preparePickUpDigitTrajectory(person, "right", ball);
      const seated = model.close(goal, fingers.joints, 0.8 * 2 * radius + 0.025);
      assert.ok(seated, table(goal, fingers, measured(person, "right", goal, centre, radius, fingers.joints)));
      const seen = measured(person, "right", goal, centre, radius, seated);
      for (const digit of POWER) {
        assert.ok(seen[digit].gap >= -0.001 && seen[digit].gap <= 0.002, `${digit}: ${mm(seen[digit].gap)}`);
        assert.ok(seen[digit].height >= 0, digit);
      }
      // The opposite hand must keep the same clearances after the rig's
      // coupled swing and twist gate has read the solved angles back.
      const mirrored = motionActionContext<IAutoMovieMotionHumanPickUp.IParams>(
        person, { prop: "ball", handle: "grip", hand: "left" }, { props: [prop] },
      );
      const left = requireMotionValue(preparePickUpSearch(mirrored, "left", 0.1, target))(
        entered(mirrored.entry.posture),
      );
      assert.ok(left.sphere);
      const shown: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const digit of POWER)
        for (const bone of prepareHumanGripBones("left")(digit)) {
          const [flexion, abduction, twist] = left.sphere.joints[bone] ?? [0, 0, 0];
          const accepted = AutoMovieCoreKinematics.prepareClampJointToSkeletonOf(
            bone, person.skeleton,
          )({ bone, flexion, abduction, twist });
          shown[bone] = [accepted.flexion ?? 0, accepted.abduction ?? 0, accepted.twist ?? 0];
        }
      const mirroredGaps = measured(person, "left", left.chosen.wrist, centre, radius, shown);
      for (const digit of POWER) {
        const { gap, height } = mirroredGaps[digit];
        assert.ok(gap >= -0.001 && gap <= 0.002, `left ${digit}: ${mm(gap)}`);
        assert.ok(height >= 0, `left ${digit}: ${mm(height)}`);
      }
    });

    test(`${name}'s fingers spread round the ball the palm cups, and each digit reads its signed gap to the ball`, () => {
      const closed = close(wrist, [sphere(centre, radius)]);
      const { joints, gaps } = closed;
      const ball = measured(person, "right", wrist, centre, radius, joints);
      const found: string = table(wrist, closed, ball);
      // A digit stopped on a neighbour, or curled to its range's end, reads
      // how far it lies from the ball, never the neighbour's contact.
      for (const digit of POWER)
        assert.ok(Math.abs(gaps[digit]! - ball[digit].gap) < 1e-9, found);
      // The index, middle and ring fingers, turned onto the ball's centre,
      // close on it.
      for (const digit of ["Index", "Middle", "Ring"] as const)
        assert.ok(ball[digit].gap >= 0 && ball[digit].gap <= CONTACT, found);
      // A digit off the ball has curled every joint to its range's end: no
      // digit stops short of the ball on a neighbour.
      for (const digit of POWER)
        assert.ok(ball[digit].gap <= CONTACT || ended(digit, joints), found);
      // No digit curls into the floor the ball rests on.
      for (const digit of POWER) assert.ok(ball[digit].height >= 0, found);
      // Every wrist a pickup can settle on lays the palm on the ball turned
      // about the approach through its centre, at a tilt of the grasp (or a
      // turn about the vertical, the same turn here), and the ball is the
      // same to every such hand: each closes alike.
      for (const tilt of [-90, -30, 45, 180]) {
        const turned = close(
          prepareHumanGraspHand(person, "right", "flat")(
            { point: centre, approach: down, axis: { x: 1, y: 0, z: 0 }, width: 2 * radius },
            tilt,
          ),
          [sphere(centre, radius)],
        );
        for (const digit of POWER)
          assert.ok(Math.abs(turned.gaps[digit]! - gaps[digit]!) < 1e-9, `${digit} at a ${tilt} degree tilt; ${found}`);
        for (const [bone, angles] of Object.entries(joints) as [AutoMovieHumanoidBone, readonly [number, number, number]][])
          angles.forEach((angle, axis) =>
            assert.ok(Math.abs(turned.joints[bone]![axis]! - angle) < 1e-6, `${bone} at a ${tilt} degree tilt`),
          );
      }
      // Each finger flexes in the plane through the ball's centre, or its
      // knuckle has spread to its range's end toward it.
      const at: IAutoMovieVector3 = carry(person, "right", wrist, centre);
      fingers.forEach((finger, place) => {
        const bone: AutoMovieHumanoidBone = knuckles[place]!;
        const abduction: number = joints[bone]![1];
        const { min, max } = spread(bone);
        const off: number = offPlane(person, "right", joints, at, finger);
        assert.ok(
          off <= CONTACT || abduction === min || abduction === max,
          `${finger} flexes ${mm(off)} off the ball's centre at ${abduction.toFixed(2)} degrees; ${found}`,
        );
      });
    });

    test(`${name}'s fingers spread only round a ball within its diameter of the palm`, () => {
      // The palm lies on the laid ball's top, set back along the approach as
      // far as its straight fingers need; the ball moved down the approach
      // lies just within, then just beyond, a diameter of it.
      const lift: number = radius + standOff(wrist);
      assert.ok(palmGap(wrist) >= 0 && palmGap(wrist) <= 1e-8, `palm gap ${mm(palmGap(wrist))}`);
      assert.ok(lift < 2 * radius - 0.001, `the palm lies ${mm(lift)} from the centre`);
      for (const [beyond, cupped] of [
        [2 * radius - lift - 0.001, true],
        [2 * radius - lift + 0.001, false],
      ] as const) {
        const moved: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(centre, down, beyond);
        const { joints, gaps } = close(wrist, [sphere(moved, radius)]);
        const ball = measured(person, "right", wrist, moved, radius, joints);
        for (const digit of POWER) assert.ok(Math.abs(gaps[digit]! - ball[digit].gap) < 1e-9);
        const at: IAutoMovieVector3 = carry(person, "right", wrist, moved);
        fingers.forEach((finger, place) => {
          const bone: AutoMovieHumanoidBone = knuckles[place]!;
          const abduction: number = joints[bone]![1];
          if (cupped) {
            const { min, max } = spread(bone);
            const off: number = offPlane(person, "right", joints, at, finger);
            assert.ok(
              off <= CONTACT || abduction === min || abduction === max,
              `${finger} flexes ${mm(off)} off a cupped ball's centre at ${abduction.toFixed(2)} degrees`,
            );
          } else assert.equal(abduction, 0, `${finger} keeps its knuckle beside a ball off the palm`);
        });
      }
    });

    test(`${name}'s widened grasp stands the palm off, and a digit at its range's end lies off the ball by no more`, () => {
      // The pickup's retry lays the palm for a ball wider by `WIDENED`: the
      // same hand turned the same way, moved up the approach.
      const wide: IAutoMovieMotionHumanHand.IWrist = prepareHumanGraspHand(person, "right", "flat")({
        point: centre,
        approach: down,
        axis: { x: 1, y: 0, z: 0 },
        width: 2 * radius + WIDENED,
      });
      const grown: number = standOff(wide) - standOff(wrist);
      const clearance = palmGap(wide) - WIDENED / 2;
      assert.ok(clearance >= 0 && clearance <= 1e-8, `widened palm gap error ${mm(clearance)}`);
      assert.ok(
        grown > 0 &&
          Math.abs(AutoMovieCoreVector3.distance(wide.point, wrist.point) - grown) < 1e-9,
      );
      const narrow = close(wrist, [sphere(centre, radius)]);
      const widened = close(wide, [sphere(centre, radius)]);
      const near = measured(person, "right", wrist, centre, radius, narrow.joints);
      const far = measured(person, "right", wide, centre, radius, widened.joints);
      const found: string = `${table(wrist, narrow, near)} | ${table(wide, widened, far)}`;
      for (const digit of POWER) {
        assert.ok(Math.abs(widened.gaps[digit]! - far[digit].gap) < 1e-9, found);
        if (near[digit].gap <= CONTACT)
          // A digit that met the ball still meets it.
          assert.ok(far[digit].gap >= 0 && far[digit].gap <= CONTACT, found);
        else {
          // A digit at its range's end keeps its angles, so the hand's move
          // carries it rigidly: its gap changes by no more than the move.
          assert.ok(ended(digit, narrow.joints) && ended(digit, widened.joints), found);
          for (const bone of prepareHumanGripBones("right")(digit))
            assert.deepEqual(widened.joints[bone], narrow.joints[bone], found);
          assert.ok(Math.abs(far[digit].gap - near[digit].gap) <= grown + 1e-9, found);
        }
      }
    });
  }
});
