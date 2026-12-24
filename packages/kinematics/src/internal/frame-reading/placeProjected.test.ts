import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieHeightRule,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieStagingVelocity,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { acceptStaged } from "../test/acceptStaged";
import { placeFrames } from "./placeFrames";

const { rotateVector, multiply, normalize, fromAxisAngleVector } = AutoMovieGeometryQuaternion;
const { addScaled, cross, distance, dot, length, scale, subtract } = AutoMovieGeometryVector3;
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const STILL: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
const NAME = { type: "world", place: { position: at(0, 0, 0), rotation: STILL } } as const;
const ALONG: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(at(0.1, -1, 0.2));

const rigOf = (id: string, solids: readonly IAutoMovieRigSolid[]): IAutoMovieResolvedRig => acceptStaged(AutoMovieKinematicsRigAdmission.admit({
  rig: {
    type: "rig", id, location: { file: "rigs.ts", line: 1, column: 1 }, materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [{ id: "one", mass: null, solids }],
  },
}));
const solid = { id: "solid", material: "wood", transform: { position: at(0.1, -0.05, 0.2), rotation: normalize({ x: 0.1, y: 0, z: 0.2, w: 1 }) } };
const terrain = (rule: IAutoMovieHeightRule): IAutoMovieRigSolid => ({
  kind: "terrain", id: "ground", material: "wood",
  ground: { kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", rule, boundary: [{ x: -9, z: -9 }, { x: 9, z: -9 }, { x: 9, z: 9 }, { x: -9, z: 9 }], holes: [] },
});
const SOLIDS: Readonly<Record<string, IAutoMovieRigSolid>> = {
  ball: { ...solid, kind: "sphere", radius: 0.9 },
  capsule: { ...solid, kind: "capsule", radius: 0.7, halfLength: 0.3 },
  // It lies, so that the line meets its side.
  drum: { ...solid, transform: { ...solid.transform, rotation: normalize({ x: 0.8, y: 0, z: 0.1, w: 1 }) }, kind: "cylinder", radius: 0.7, halfLength: 0.8 },
  box: { ...solid, kind: "box", halfExtents: at(1, 0.5, 1) },
  slope: terrain({ kind: "plane", originHeight: 0, slopeX: 0.2, slopeZ: 0.1 }),
  grid: terrain({ kind: "heightfield", originX: -8, originZ: -8, spacingX: 4.1, spacingZ: 4.1, columns: 5, rows: 5, samples: Array.from({ length: 25 }, (_, one) => ((one * 7) % 11) / 10) }),
  relief: terrain({
    kind: "graded", extent: { x: -10, z: -10, width: 20, depth: 20 }, tolerance: 0.02, beds: [],
    relief: { kind: "noise", seed: "0123456789abcdef", originX: 0, originZ: 0, mean: 0, amplitude: 0.5, wavelength: 6, octaves: 1, roughness: 0.5 },
  }),
};
const SOURCE: IAutoMovieResolvedRig = rigOf("source", []);

/** A body that moves and turns evenly, seen at a second. */
function sweep(rig: IAutoMovieResolvedRig, place: IAutoMovieRigidTransform, velocity: Required<IAutoMovieStagingVelocity>, second: number): AutoMovieKinematicsTreeSweep.ISweep {
  return acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
    rig, want: { velocities: true, mass: false },
    pose: {
      body: 0, velocity, values: new Float64Array(0), rates: new Float64Array(0),
      root: {
        position: addScaled(place.position, velocity.linear, second),
        rotation: normalize(multiply(fromAxisAngleVector(scale(velocity.angular, (second * Math.PI) / 180)), place.rotation)),
      },
    },
  }));
}
const START: IAutoMovieRigidTransform = { position: at(0.15, 2.5, -0.2), rotation: normalize({ x: 0.2, y: 0.5, z: -0.1, w: 1 }) };
const NONE: Required<IAutoMovieStagingVelocity> = { linear: at(0, 0, 0), angular: at(0, 0, 0) };
const lay = (direction?: IAutoMovieVector3, onto: readonly number[] = [1]): IAutoMovieResolvedFrame => ({
  type: "derived", rule: { type: "projected", from: NAME, onto: ["b"], ...(direction ? { direction } : {}) },
  of: [{ type: "fixed", body: 0, link: 0, site: -1, transform: { position: at(0, 0, 0), rotation: STILL } }],
  bodies: Int32Array.from(onto), statements: new Int32Array(), moment: -1,
});
const placeAt = (
  rig: IAutoMovieResolvedRig, second: number = 0, start: IAutoMovieRigidTransform = START, frame: IAutoMovieResolvedFrame = lay(ALONG), tolerance: number = 1e-3,
) => {
  const stands: boolean = rig.rig.links[0]!.solids[0]!.kind === "terrain";
  return placeFrames({
    bodies: [{ rig: SOURCE }, { rig }, { rig }], relations: [], loose: [], frames: [frame], bases: null, kept: [], tolerance,
    links: [
      sweep(SOURCE, start, { linear: at(0.4, -0.3, 0.7), angular: at(25, -40, 10) }, second),
      sweep(rig, { position: at(0, 0, 0), rotation: STILL }, stands ? NONE : { linear: at(-0.2, 0.5, 0.1), angular: at(12, 30, -20) }, second),
      null,
    ],
  });
};

describe("A frame laid onto a surface along a line", () => {
  test("it stands on the surface, and its velocity is the change over time", () => {
    const step: number = 1e-5;
    for (const [name, one] of Object.entries(SOLIDS)) {
      const rig: IAutoMovieResolvedRig = rigOf(name, [one]);
      const answer = placeAt(rig);
      const now = acceptStaged(answer)[0]!;
      assert.equal(answer.warnings, undefined, name);
      const way: IAutoMovieVector3 = subtract(now.at.position, START.position);
      assert.ok(length(cross(way, ALONG)) < 1e-12 && dot(way, ALONG) > 0, name);
      const [up, front]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [rotateVector(now.at.rotation, at(0, 1, 0)), rotateVector(now.at.rotation, at(0, 0, 1))];
      assert.ok(dot(up, ALONG) < 0, name);
      // No other direction along the surface is nearer to the +Z that is laid.
      const ahead: IAutoMovieVector3 = rotateVector(START.rotation, at(0, 0, 1));
      const nearest: number = dot(front, ahead);
      for (const angle of [-0.01, 0.01, 2]) assert.ok(dot(rotateVector(fromAxisAngleVector(scale(up, angle)), front), ahead) < nearest, name);

      const [before, after] = [-step, step].map((second) => acceptStaged(placeAt(rig, second))[0]!.at);
      const moved: IAutoMovieVector3 = scale(subtract(after!.position, before!.position), 1 / (2 * step));
      const { x, y, z, w } = before!.rotation;
      const turn = multiply(after!.rotation, { x: -x, y: -y, z: -z, w });
      const turned: IAutoMovieVector3 = scale(turn, ((turn.w < 0 ? -2 : 2) * 180) / Math.PI / (2 * step));
      assert.ok(length(subtract(moved, now.velocity!.linear)) < 1e-6, `${name}: ${JSON.stringify([moved, now.velocity])}`);
      assert.ok(length(subtract(turned, now.velocity!.angular)) < 1e-3, `${name}: ${JSON.stringify([turned, now.velocity])}`);
    }
  });

  test("the nearest of several solids is met, and without a direction the line falls straight down", () => {
    const rig: IAutoMovieResolvedRig = rigOf("two", [
      { ...solid, id: "low", transform: { position: at(0, 0, 0), rotation: STILL }, kind: "box", halfExtents: at(1, 0.5, 1) },
      { ...solid, id: "high", transform: { position: at(0, 1, 0), rotation: STILL }, kind: "box", halfExtents: at(1, 0.25, 1) },
    ]);
    const { position } = acceptStaged(placeAt(rig, 0, START, lay()))[0]!.at;
    assert.ok(distance(position, at(START.position.x, 1.25, START.position.z)) < 1e-14);
  });

  test("a start that has sunk in by no more than the tolerance stands on the surface, whatever the size", () => {
    for (const size of [0.01, 1, 100]) {
      const rig: IAutoMovieResolvedRig = rigOf("box", [{ ...solid, transform: { position: at(0, 0, 0), rotation: STILL }, kind: "box", halfExtents: at(size, size, size) }]);
      const sunk = (share: number): number =>
        acceptStaged(placeAt(rig, 0, { position: at(0, size * (1 - 1e-3 * share), 0), rotation: STILL }, lay(), 1e-3 * size))[0]!.at.position.y;
      assert.ok(Math.abs(sunk(0.9) - size) < 1e-12 * size);
      assert.ok(Math.abs(sunk(1.1) + size) < 1e-12 * size);
    }
  });

  test("where the surface settles no place or no direction the frame is drawn with what is assumed, and told", () => {
    const box: IAutoMovieResolvedRig = rigOf("box", [{ ...solid, transform: { position: at(0, 0, 0), rotation: STILL }, kind: "box", halfExtents: at(1, 1, 1) }]);
    const told = (answer: ReturnType<typeof placeAt>, count: number = 1): IAutoMovieRigidTransform => {
      assert.deepEqual((answer.warnings ?? []).map(({ kind, severity, segments }) => [kind, severity, segments]), Array.from({ length: count }, () => ["missing", "warning", ["frames", 0]]));
      return acceptStaged(answer)[0]!.at;
    };
    const kept = ({ position, rotation }: IAutoMovieRigidTransform): boolean =>
      distance(position, START.position) < 1e-15 && 1 - Math.abs(AutoMovieGeometryQuaternion.dot(rotation, START.rotation)) < 1e-15;
    assert.ok(kept(told(placeAt(box, 0, START, lay(at(0, 1, 0))))));
    // A body that is absent is passed by, and told beside the line that meets nothing.
    assert.ok(kept(told(placeAt(box, 0, START, lay(undefined, [2])), 2)));
    assert.ok(distance(told(placeAt(box, 0, START, lay(undefined, [2, 1]))).position, at(START.position.x, 1, START.position.z)) < 1e-14);
    // Tipped back until +Z points up, the frame came from one that looked along +Z with its +Y up.
    const tipped: IAutoMovieRigidTransform = { position: START.position, rotation: normalize({ x: -1, y: 0, z: 0, w: 1 }) };
    const laid: IAutoMovieRigidTransform = told(placeAt(box, 0, tipped, lay()));
    assert.ok(distance(rotateVector(laid.rotation, at(0, 1, 0)), at(0, 1, 0)) < 1e-12);
    assert.ok(distance(rotateVector(laid.rotation, at(0, 0, 1)), at(0, 0, 1)) < 1e-12);
  });
});
