import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryHumanoidRomOperations as Humanoid,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareBodyCapture } from "./prepareBodyCapture";

const link = (bone: Bone, parent: Bone | null, y: number): IAutoMovieBone => ({ bone, parent, constraint: null,
  rest: { translation: { x: 0, y, z: 0 }, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } } });
/** Metres that one unit of a root's first three variables moves it. */
const STRIDE: number = 0.83;
/** A trunk whose three masses all lie one metre over its root while it is upright. */
const BODY = Solve.prepareArticulatedBody({
  skeleton: { id: "trunk", bones: [link("hips", null, 0.95), link("spine", "hips", 0.12), link("chest", "spine", 0.14)] },
  constraint: (bone) => Humanoid.DEFAULT_HUMANOID_ROM[bone] ?? null, stride: STRIDE, bones: new Set<Bone>(["spine", "chest"]),
  jointAxes: AutoMovieGeometryHumanoidJointAxes, restFrames: Humanoid.HUMANOID_REST_FRAMES,
  segments: [{ bone: "hips", mass: 8, centre: { x: 0, y: 0.05, z: 0 } }, { bone: "spine", mass: 8, centre: { x: 0, y: -0.07, z: 0 } },
    { bone: "chest", mass: 16, centre: { x: 0, y: -0.21, z: 0 } }],
});
const AWAY: number = 0.001;
/** A body at a place along x, with its speed, its joints and its part of the weight. */
function standing(actor: number, x: number, speed: number, share: number, joints: readonly IAutoMovieJointPose[] = []) {
  const root = (seconds: number): Frame => ({ position: { x: x + speed * seconds, y: 0, z: 0 }, rotation: Q.identity() });
  const pose = BODY.open();
  pose.refer(root(0), joints);
  return { actor, body: BODY, pose, share, drift: { root: root(AWAY), joints, seconds: AWAY } };
}
const EDGES = [{ normal: { x: 1, y: 0, z: 0 }, offset: 0.15 }, { normal: { x: -1, y: 0, z: 0 }, offset: 0.15 }];
const zero = (): Float64Array => new Float64Array(BODY.count);

describe("prepareBodyCapture", () => {
  it("carries the common centre on by its velocity, for the lowest and the highest plane", () => {
    // The centre is at 0.1 m and moves at 0.8 / 3 m/s.
    const { edges, follow, outside, share } = prepareBodyCapture([standing(0, 0, 0.5, 2 / 3), standing(1, 0.3, -0.2, 1 / 3)],
      { edges: EDGES, floor: 0, height: 0.2, standing: true });
    follow([zero(), zero()], [zero(), zero()]);
    const reach = [1, 0.8].map((height) => 0.1 + 0.8 / 3 * Math.sqrt(height / 9.80665));
    const beyond: number[] = reach.flatMap((x) => [x - 0.15, -x - 0.15]);
    const known = edges();
    assert.equal(known.length, 4);
    // A plan keeps a little more than what is judged.
    for (const [i, value] of beyond.entries())
      assert.ok(Math.abs(known[i]!.beyond - Film.FILM_REFINEMENT - value) < 1e-9, `${i}: ${known[i]!.beyond}`);
    assert.ok(Math.abs(outside() - Math.max(...beyond)) < 1e-9);
    assert.ok(Math.abs(share(outside()) -(Math.max(...beyond) + Film.FILM_REFINEMENT) / Film.FILM_REFINEMENT) < 1e-6);
  });

  it("states bounds that hold for a shift of the centre and its rate", () => {
    const bodies = [standing(0, 0, 0.5, 2 / 3), standing(1, 0.3, -0.2, 1 / 3)];
    const { edges, follow } = prepareBodyCapture(bodies, { edges: EDGES, floor: 0, height: 0.2, standing: true });
    follow([zero(), zero()], [zero(), zero()]);
    const before = edges();
    // Both bodies move 4 cm along x and go on at 0.3 m/s, by the first variable of the root.
    const along = (metres: number): Float64Array => {
      const all: Float64Array = zero();
      all[0] = metres / STRIDE;
      return all;
    };
    const changes = bodies.map(() => along(0.04)), rates = bodies.map(() => along(0.3));
    for (const [a, { pose }] of bodies.entries()) pose.move(changes[a]!, 0);
    follow(changes, rates);
    for (const [i, { beyond }] of edges().entries()) {
      const { normal, seconds, beyond: known } = before[i]!;
      assert.ok(Math.abs(beyond - known - normal.x * (0.04 + seconds * 0.3)) < 1e-9, `${i}: ${beyond}`);
    }
  });
});
