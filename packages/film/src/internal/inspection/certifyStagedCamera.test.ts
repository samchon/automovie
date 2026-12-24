import type {
  IAutoMovieCompilerVerdict, IAutoMovieEnvironmentCollisionShape, IAutoMovieFilmView, IAutoMovieRigidTransform,
  IAutoMovieStagedMotion, IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionNaming, AutoMovieKinematicsMotionPlaying, AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameInputs } from "../camera/frameInputs";
import { placeCamera } from "../camera/placeCamera";
import { preparePlacement } from "../camera/preparePlacement";
import { preparePlacementWay } from "../camera/preparePlacementWay";
import type { IStagedFeature } from "../staged/IStagedFeature";
import { resolveFeature } from "../staged/resolveFeature";
import { certifyStagedCamera } from "./certifyStagedCamera";

type IShot = Parameters<typeof frameInputs>[0];

const UNTURNED: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const GATE: IAutoMovieFilmView.IProjection = { left: -1, right: 1, top: 0.5, bottom: -0.5, near: 0.1, far: 100 };
const TOLERANCE: Parameters<typeof certifyStagedCamera>[0]["tolerance"] = { distance: 5e-3, angle: 0.1, time: 1e-4 };

/** A ball of the environment. */
function ball(position: IAutoMovieVector3, radius: number): IAutoMovieEnvironmentCollisionShape {
  const { x, y, z } = position;
  return {
    id: "ball", entryId: "ball", partId: null, anchored: true, material: null, frame: { ...UNTURNED, position },
    bounds: { min: { x: x - radius, y: y - radius, z: z - radius }, max: { x: x + radius, y: y + radius, z: z + radius } },
    geometry: { kind: "sphere", radius },
  };
}

/** A post of two sites one metre apart whose ball of 0.2 m starts at a place and keeps one velocity for 4 s. */
function post(start: IAutoMovieVector3, velocity: IAutoMovieVector3): IAutoMovieStagedMotion {
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "post", location: { file: "rigs.ts", line: 1, column: 1 }, materials: [{ id: "wood" }],
    links: [{ id: "post", mass: null, solids: [{ kind: "sphere", id: "knob", material: "wood", radius: 0.2, transform: UNTURNED }] }],
    sites: ([["top", 0.5], ["base", -0.5]] as const).map(([id, y]) =>
      ({ id, on: { type: "link", id: "post", frame: { ...UNTURNED, position: { x: 0, y, z: 0 } } }, surface: { type: "point" } })),
  } });
  assert.ok(rig.success);
  const times: Float64Array = Float64Array.of(0, 4);
  const interval = { start: 0, end: 4 };
  return {
    type: "staged-motion", staging: "test", digest: "", interval, relations: [], events: [], instants: [],
    curves: [
      { kind: "place", width: 3, times, coefficients: Float64Array.of(start.x, velocity.x, 0, 0, start.y, velocity.y, 0, 0, start.z, velocity.z, 0, 0) },
      { kind: "attitude", width: 4, times, coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
    ],
    orders: [{ interval, bodies: Int32Array.of(0) }],
    bodies: [{ id: "post", rig: rig.value, exists: [interval], coordinates: new Int32Array(), still: new Float64Array(),
      placements: [{ type: "free", interval, place: 0, attitude: 1 }], loose: [] }],
  };
}

const EMPTY: IAutoMovieStagedMotion = {
  type: "staged-motion", staging: "test", digest: "", interval: { start: 0, end: 4 },
  curves: [], bodies: [], orders: [], relations: [], events: [], instants: [],
};

/** Judge a camera of 0.1 m whose shot begins at film second 1. */
function certify(placement: IShot["placement"], options: {
  readonly motion?: IAutoMovieStagedMotion;
  readonly obstacle?: IAutoMovieEnvironmentCollisionShape;
  readonly interval?: { readonly start: number; readonly end: number };
  readonly terminal?: boolean;
}): IAutoMovieCompilerVerdict["type"] {
  const { motion = EMPTY, obstacle, interval = { start: 1, end: 2 }, terminal = false } = options;
  const inputs: ReturnType<typeof frameInputs> = frameInputs({
    placement, focus: { type: "distance", metres: 4 }, clearance: { type: "refuse", radius: 0.1 },
    subjects: [{ id: "post", performer: "post", hard: null, dead: null,
      frames: [{ type: "site", path: ["top"] }, { type: "site", path: ["base"] }] }],
  } as unknown as IShot, 1);
  const names: ReturnType<typeof AutoMovieKinematicsMotionNaming.index> = AutoMovieKinematicsMotionNaming.index({ motion });
  const player: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  const plan: ReturnType<typeof preparePlacement> = preparePlacement(placement, inputs, GATE, 1, [interval.start, interval.end]);
  const course: ReturnType<typeof preparePlacementWay> = preparePlacementWay(placement, inputs, GATE, 1, new Map());
  assert.ok(names.success && player.success && plan.success && course);
  const features: Map<object, IStagedFeature> = new Map();
  if (motion.bodies.length) for (const [key, { frame, offset }] of inputs.points) {
    const feature: ReturnType<typeof resolveFeature> = resolveFeature(motion, names.value, frame, offset);
    assert.ok(feature.success);
    features.set(key, feature.value);
  }
  const verdicts: ReturnType<typeof certifyStagedCamera> = certifyStagedCamera({
    motion, tolerance: TOLERANCE, obstacles: obstacle ? [obstacle] : [], radius: 0.1, interval, terminal, features,
    course: placement.type === "fixed" ? null : course,
    sample: (second, side) => player.value.read({ second, side }),
    camera: (sample): IAutoMovieVector3 | null => plan.value(sample, new Map(), placeCamera)?.position ?? null,
  });
  assert.ok(verdicts.length);
  const worst = (["violation", "undecided", "proof"] as const).find((type) => verdicts.some(({ verdict }): boolean => verdict.type === type))!;
  for (const { verdict } of verdicts) if (verdict.type === "violation") {
    const { filmTime } = verdict.witness as { filmTime: number };
    assert.ok(filmTime >= interval.start && filmTime <= interval.end);
  }
  return worst;
}

function stand(x: number): Extract<IShot["placement"], { type: "fixed" }> {
  return { type: "fixed", frame: { ...UNTURNED, position: { x, y: 0, z: 0 } } } as Extract<IShot["placement"], { type: "fixed" }>;
}

function move(easing: unknown): IShot["placement"] {
  return { type: "move", start: 0, end: 1, from: stand(0), to: stand(10), easing } as IShot["placement"];
}

function track(easing: unknown): IShot["placement"] {
  return { type: "path", keys: [{ seconds: 0, distance: 0, easing }, { seconds: 1, distance: 10 }],
    path: { points: [{ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }], join: "straight" } } as unknown as IShot["placement"];
}

// The control points (1, 0) and (0, 1) make the easing upright at half time. The
// camera covers most of the 10 m within a millisecond there.
test("an eased camera that passes a ball between two pictures is not called clear", (): void => {
  const upright = { x1: 1, y1: 0, x2: 0, y2: 1 };
  for (const placement of [move(upright), track(upright)]) {
    assert.notEqual(certify(placement, { obstacle: ball({ x: 4.5, y: 0, z: 0 }, 0.1) }), "proof");
    assert.equal(certify(placement, { obstacle: ball({ x: 4.5, y: 0.25, z: 0 }, 0.1) }), "proof");
  }
  for (const placement of [move("linear"), track("linear"), move("easeInOut"), track("easeInOut")]) {
    assert.equal(certify(placement, { obstacle: ball({ x: 4.5, y: 0, z: 0 }, 0.1) }), "violation");
    assert.equal(certify(placement, { obstacle: ball({ x: 4.5, y: 0.25, z: 0 }, 0.1) }), "proof");
  }
});

// A step shows the first station until its next key and the second from it on.
test("a camera that jumps is judged on both sides of the jump and not between", (): void => {
  for (const placement of [move("step"), { ...track("step"), outside: "hold" } as IShot["placement"]]) {
    assert.equal(certify(placement, { obstacle: ball({ x: 5, y: 0, z: 0 }, 1) }), "proof");
    assert.equal(certify(placement, { obstacle: ball({ x: 10, y: 0, z: 0 }, 1) }), "proof");
    assert.equal(certify(placement, { obstacle: ball({ x: 10, y: 0, z: 0 }, 1), terminal: true }), "violation");
    assert.equal(certify(placement, { obstacle: ball({ x: 10, y: 0, z: 0 }, 1), interval: { start: 1, end: 3 } }), "violation");
    assert.equal(certify(placement, { obstacle: ball({ x: 0, y: 0, z: 0 }, 1), interval: { start: 2, end: 3 } }), "proof");
  }
});

test("a millimetre inside the ball of a resting camera is a violation, whatever the tolerance", (): void => {
  assert.equal(certify(stand(0), { obstacle: ball({ x: 0.299, y: 0, z: 0 }, 0.2) }), "violation");
  assert.equal(certify(stand(0), { obstacle: ball({ x: 0.306, y: 0, z: 0 }, 0.2) }), "proof");
});

test("a camera without a place at an instant is never called clear", (): void => {
  const early = track("linear");
  assert.equal(certify(early, { obstacle: ball({ x: 5, y: 9, z: 0 }, 1), interval: { start: 1, end: 3 } }), "undecided");
});

// The knob of 0.2 m passes with 2 m/s. Its least distance to the camera is the side
// distance, so the gap is this distance less 0.3 m.
test("a body that passes a resting camera is judged by its least distance", (): void => {
  for (const [side, expected] of [[0.31, "proof"], [0.29, "violation"]] as const)
    assert.equal(certify(stand(0), { motion: post({ x: -4, y: side, z: 0 }, { x: 2, y: 0, z: 0 }), interval: { start: 1, end: 3 } }), expected);
  // At 200 m/s it is within reach for 3 ms, which no picture shows.
  assert.equal(certify(stand(0), { motion: post({ x: -401, y: 0, z: 0 }, { x: 200, y: 0, z: 0 }), interval: { start: 1, end: 3 } }), "violation");
});

// The post is one metre high and fills half of the gate's height, so the camera stays
// two metres before it and beside a ball at rest it moves as the post does.
test("a camera that follows a body is judged over its whole way", (): void => {
  const follow = { type: "single", region: "post", bearing: { x: 0, y: 0, z: 1 },
    point: { x: 0.5, y: 0.5 }, top: 0.25, bottom: 0.75 } as unknown as IShot["placement"];
  // The slopes of both edges are 2.5 and -2.5 at a near plane of 0.1 m, so the distance is 0.2 m.
  const motion: IAutoMovieStagedMotion = post({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
  const plane: number = 0.2;
  assert.equal(certify(follow, { motion, obstacle: ball({ x: 0.3, y: 0.25, z: plane }, 0.1), interval: { start: 1, end: 3 } }), "violation");
  const far: IAutoMovieStagedMotion = { ...motion, bodies: motion.bodies.map((body) => ({ ...body, rig: { ...body.rig,
    rig: { ...body.rig.rig, links: body.rig.rig.links.map((link) => ({ ...link, solids: [] })) } } })) };
  assert.equal(certify(follow, { motion: far, obstacle: ball({ x: 0.3, y: 0.25, z: plane }, 0.1), interval: { start: 1, end: 3 } }), "proof");
  assert.equal(certify(follow, { motion: far, obstacle: ball({ x: 0.3, y: 0.15, z: plane }, 0.1), interval: { start: 1, end: 3 } }), "violation");
});
