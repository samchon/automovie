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

import { BodyRow } from "./BodyRow";
import { prepareBodyCapture } from "./prepareBodyCapture";

const link = (bone: Bone, parent: Bone | null, y: number): IAutoMovieBone => ({ bone, parent, constraint: null,
  rest: { translation: { x: 0, y, z: 0 }, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } } });
/** A trunk whose three masses all lie one metre over its root while it is upright. */
const BODY = Solve.prepareArticulatedBody({
  skeleton: { id: "trunk", bones: [link("hips", null, 0.95), link("spine", "hips", 0.12), link("chest", "spine", 0.14)] },
  constraint: (bone) => Humanoid.DEFAULT_HUMANOID_ROM[bone] ?? null, stride: 0.83, bones: new Set<Bone>(["spine", "chest"]),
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
    const { source, move, share } = prepareBodyCapture([standing(0, 0, 0.5, 2 / 3), standing(1, 0.3, -0.2, 1 / 3)],
      { edges: EDGES, floor: 0, height: 0.2, standing: true });
    move([zero(), zero()], [zero(), zero()]);
    const { values } = source.open();
    source.read();
    const reach = [1, 0.8].map((height) => 0.1 + 0.8 / 3 * Math.sqrt(height / 9.80665));
    const outside: number[] = reach.flatMap((x) => [x - 0.15, -x - 0.15]);
    for (const [i, value] of outside.entries())
      assert.ok(Math.abs(values[i]! / BodyRow.metre - Film.FILM_REFINEMENT - value) < 1e-9, `${i}: ${values[i]}`);
    assert.equal(values.length, 4);
    assert.ok(Math.abs(share() - (Math.max(...outside) + Film.FILM_REFINEMENT) / Film.FILM_REFINEMENT) < 1e-6);
  });

  it("differentiates its rows by the change and the rate of every body", () => {
    const bent: IAutoMovieJointPose[] = [{ bone: "spine", flexion: 20, abduction: 5, twist: 10 }];
    const bodies = [standing(0, 0, 0.5, 2 / 3, bent), standing(1, 0.3, -0.2, 1 / 3)];
    const { source, move } = prepareBodyCapture(bodies, { edges: EDGES, floor: 0, height: 0.2, standing: true });
    const { count } = BODY;
    const width: number = 4 * count;
    const at: Float64Array = Float64Array.from({ length: width }, (_, i) => 0.05 * Math.sin(3 * i + 1));
    const show = (all: Float64Array): void => {
      const block = (from: number): Float64Array => all.slice(from * count, (from + 1) * count);
      for (const [a, { pose }] of bodies.entries()) pose.move(block(2 * a), 0);
      move([block(0), block(2)], [block(1), block(3)]);
    };
    const { values, slopes } = source.open();
    assert.deepEqual(source.columns, [{ type: "change", actor: 0 }, { type: "rate", actor: 0 },
      { type: "change", actor: 1 }, { type: "rate", actor: 1 }]);
    show(at);
    source.slope();
    const known: Float64Array = slopes.slice();
    const step: number = 1e-4;
    for (let i: number = 0; i < width; ++i) {
      const [high, low] = [step, -step].map((by) => {
        const moved: Float64Array = at.slice();
        moved[i]! += by;
        show(moved);
        source.read();
        return values.slice();
      }) as [Float64Array, Float64Array];
      for (let row: number = 0; row < 4; ++row) {
        const expected: number = (high[row]! - low[row]!) / (2 * step);
        // A thousandth of a millimetre for each unit of a variable.
        assert.ok(Math.abs(known[row * width + i]! - expected) < 1e-3, `${row} by ${i}: ${known[row * width + i]} and ${expected}`);
      }
    }
  });
});
