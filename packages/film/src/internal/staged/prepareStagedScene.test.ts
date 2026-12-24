import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference, IAutoMovieRigidTransform, IAutoMovieShotSpatialSelectorFeature, IAutoMovieStagedMotion, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import { stagedBody } from "./stagedBody";

const FRAME: IAutoMovieRigidTransform = { position: { x: 7, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

function moving(): IAutoMovieStagedMotion {
  return postMotion({ x: -4, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
}

function site(body: string, frame: string): IAutoMovieFrameReference {
  return { type: "body", body, frame };
}

function selector(frame: IAutoMovieFrameReference): IAutoMovieShotSpatialSelectorFeature {
  return { kind: "feature", frame };
}

test("every frame that a shot names is followed where its body is", (): void => {
  const top: IAutoMovieFrameReference = site("post", "top");
  const flag: object = selector({ type: "offset", from: site("post", "flag"), by: { ...FRAME, position: { x: 1, y: 0, z: 0 } } });
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(moving(), {
    subjects: [{ id: "hero", hard: null, dead: null, frames: [top] }],
    events: [{ id: "arrive", predicates: [{ kind: "position", subject: flag, axis: "x", operator: "==", value: 0, tolerance: 1 }] }],
  });
  assert.ok(scene.success);
  const { place } = scene.value.follow(1);
  // At 1 s the post has gone from -4 m to -2 m. The arm rests at 30 degrees about the up axis.
  for (const [key, expected] of [
    [top, { x: -2, y: 0.5, z: 0 }], [flag, { x: -2 + 2 * Math.cos(Math.PI / 6), y: 0, z: -1 }],
  ] as const) {
    const point: IAutoMovieVector3 | null = place(key);
    assert.ok(point && AutoMovieGeometryVector3.distance(point, expected) < 1e-12, JSON.stringify(point));
  }
  assert.equal(place({}), null);
});

test("every name that does not exist is reported at once, where it was written", (): void => {
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(moving(), {
    subjects: [
      { id: "hero", hard: null, dead: null, frames: [site("post", "top")] },
      { id: "guest", hard: null, dead: null, frames: [site("post", "base"), site("post", "lamp")] },
    ],
    events: [{ id: "meet", predicates: [
      { kind: "joint-angle", actor: "post", bone: "arm", axis: "turn", operator: "==", value: 30, tolerance: 1 },
      { kind: "distance", from: selector(site("post", "base")), to: selector(site("cart", "wheel")), operator: "<=", value: 1, tolerance: 0 },
    ] }],
    replaces: new Map([["post", { path: ["gate"], iterations: [1] }]]),
    placements: [{ id: "gate-0", path: ["gate"], iterations: [0], frame: FRAME }],
  });
  assert.ok(!scene.success && scene.value);
  // The motion plays on without the frames that nothing has.
  assert.equal(scene.value.motion.bodies[0]!.id, "post");
  assert.deepEqual(scene.errors.map(({ segments }) => segments.slice(0, 4)),
    [["subjects", 1, "frames", 1], ["events", 0, "predicates", 1], ["scene", "staging"]]);
  assert.deepEqual(scene.errors.map(({ value }) => value), ["lamp", "cart", "gate/1"]);
});

test("a body is found by its own id and by that of the placement it stands for", (): void => {
  const scene: ReturnType<typeof prepareTestScene> = prepareTestScene(moving(), {
    replaces: new Map([["post", { path: ["gate"], iterations: [1] }]]),
    placements: [{ id: "gate-0", path: ["gate"], iterations: [0], frame: FRAME }, { id: "gate-1", path: ["gate"], iterations: [1], frame: FRAME }],
  });
  assert.ok(scene.success);
  assert.deepEqual(["post", "gate-1", "gate-0"].map((id) => stagedBody(scene.value, id)), [0, 0, null]);
});
