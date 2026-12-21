import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieCompilerRequest,
  IAutoMovieHumanPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { firstPropHit } from "../projectile-flight/firstPropHit";
import type { ITrajectory } from "../projectile-flight/ITrajectory";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { preparePropFracture } from "./preparePropFracture";
import { projectClinicalPose } from "./projectClinicalPose";

test("projectClinicalPose overlays animated digits while preserving untouched base channels", () => {
  const base: IAutoMovieHumanPose = {
    arms: {
      left: { hand: { middle: { mcpFlexion: 4 } } },
      right: { hand: { middle: { mcpFlexion: 8 } } },
    },
  };
  const updated = projectClinicalPose(base, [
    { bone: "rightMiddleProximal", flexion: 0, abduction: 0, twist: 0 },
    { bone: "rightMiddleIntermediate", flexion: 12, abduction: null, twist: null },
    { bone: "chest", flexion: 10, abduction: 5, twist: -3 },
    { bone: "rightEye", flexion: 2, abduction: null, twist: 6 },
  ]);
  assert.equal(updated.arms?.left.hand?.middle?.mcpFlexion, 4);
  assert.equal(updated.arms?.right.hand?.middle?.mcpFlexion, 0);
  assert.equal(updated.arms?.right.hand?.middle?.pipFlexion, 12);
  assert.equal(updated.spine?.thoracic?.flexion, 10);
  assert.equal(updated.spine?.thoracic?.lateralFlexion, -5);
  assert.equal(updated.spine?.thoracic?.rotation, -3);
  assert.equal(updated.head?.eyes?.right.vertical, 2);
  assert.equal(updated.head?.eyes?.right.horizontal, -6);
  // Base pose is not mutated.
  assert.equal(base.arms?.right.hand?.middle?.mcpFlexion, 8);
});

test("firstPropHit resolves the exact impact instant and outward normal against a fixed box", async () => {
  const { AutoMovieGeometryPhysics } = await import("@automovie/geometry");
  const box: IAutoMoviePhysicalShape = {
    id: "wall-box",
    material: "brick",
    kind: "box",
    transform: { position: { x: 0, y: 1.25, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    halfExtents: { x: 1.2, y: 1.25, z: 0.1 },
  };
  const frame = { position: { x: 0, y: 0, z: 1.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const obstacle = {
    id: "wall",
    frame,
    solids: [{
      bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(box)(frame),
      nearest: AutoMovieGeometryPhysics.preparePhysicalShapeNearest(box),
    }],
  };
  const t0 = 0.2;
  const radius = 0.085;
  const g = Gravity.STANDARD;
  const trajectory: ITrajectory = {
    interactions: [],
    read({ filmSecond }) {
      const dt = filmSecond - t0;
      return {
        position: { x: 0, y: 1.35 - 0.5 * g * dt * dt, z: 0.38 + 8 * dt },
        velocity: { x: 0, y: -g * dt, z: 8 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
    },
  };
  const hit = firstPropHit([obstacle], "ball", {
    radius, centre: { x: 0, y: 0, z: 0 },
  }, trajectory, t0, 0.6);
  assert.ok(hit);
  assert.equal(hit.target, "wall");
  // Front face of box is z = 1.4; sphere centre reaches z = 1.4 - 0.085 = 1.315 -> dt = (1.315 - 0.38) / 8 = 0.116875.
  assert.ok(Math.abs(hit.time - (t0 + (1.4 - radius - 0.38) / 8)) < 1e-9, String(hit.time));
  assert.ok(Math.abs(hit.point.z - 1.4) < 1e-6);
  assert.ok(Math.abs(hit.normal.z + 1) < 1e-6);

  // Misses when launched away from the wall.
  const away: ITrajectory = {
    interactions: [],
    read({ filmSecond }) {
      const dt = filmSecond - t0;
      return {
        position: { x: 0, y: 1.35 - 0.5 * g * dt * dt, z: 0.38 - 8 * dt },
        velocity: { x: 0, y: -g * dt, z: -8 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
    },
  };
  assert.equal(firstPropHit([obstacle], "ball", {
    radius, centre: { x: 0, y: 0, z: 0 },
  }, away, t0, 0.6), null);
});

test("preparePropFracture returns null before hit or when intact, and places split pieces from hit onward", () => {
  const frame = { position: { x: 0, y: 0, z: 1.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const hit: Reader.IInteraction = {
    id: "hit:ball:wall:0.3",
    kind: "hit",
    source: "collisionSolver",
    filmSecond: 0.3,
    actor: "a",
    object: "ball",
    target: "wall",
    actionIndex: 0,
    occurrence: { root: "p", path: [], iterations: [] },
    reaction: null,
    point: { x: 0, y: 1.3, z: 1.4 },
    velocity: { x: 0, y: 0, z: 8 },
    normal: { x: 0, y: 0, z: -1 },
    impulse: null,
    force: null,
    exit: { x: 0, y: 0, z: 0 },
    outcome: "stick",
  };
  const stubModel = { id: "piece" } as unknown as IAutoMovieCompiledModel;
  const modelService: Pick<IAutoMovieCompilerRequest, "model"> = {
    model: {
      prepare: () => ({
        success: true,
        value: {
          read(req: { type: string; hit?: { energy: number } }) {
            if (req.type === "broken" && (req.hit?.energy ?? 0) >= 2000) {
              return {
                success: true,
                value: {
                  type: "broken",
                  split: {
                    remainder: stubModel,
                    fragments: [{ id: "brick-1", model: stubModel }],
                    velocity: { x: 0, y: 0, z: 2 },
                  },
                },
              };
            }
            return { success: true, value: { type: "broken", split: null } };
          },
        },
      }),
    } as unknown as IAutoMovieCompilerRequest["model"],
  };
  const snapshot = {
    selection: { id: "p", scope: [] },
    props: [{
      id: "wall",
      frame,
      fixed: true,
      points: {},
      subject: { type: "reference", target: "model", id: "wall-model", scope: [] },
    }],
  } as unknown as IPerformanceSnapshot;
  const fracture = preparePropFracture(snapshot, [hit], modelService);
  assert.ok(fracture);
  const reader = preparePerformanceReader(
    { actions: [], events: [], cues: [], custody: [], contacts: [], interactions: [hit], simulations: [] },
    { start: 0, end: 1 },
    () => ({ success: false, value: null, errors: [] }),
    undefined,
    { declarations: snapshot.props, sites: new Map(), fracture },
  );
  const before = reader.fracture(
    { subject: "wall", hit: hit.id, budget: { energy: 2000, momentum: { x: 0, y: 0, z: 2 } } },
    { filmSecond: 0.25 },
  );
  assert.deepEqual(before, { success: true, value: null });
  const intact = reader.fracture(
    { subject: "wall", hit: hit.id, budget: { energy: 1, momentum: { x: 0, y: 0, z: 0 } } },
    { filmSecond: 0.3 },
  );
  assert.deepEqual(intact, { success: true, value: null });
  const broken = reader.fracture(
    { subject: "wall", hit: hit.id, budget: { energy: 2000, momentum: { x: 0, y: 0, z: 2 } } },
    { filmSecond: 0.4 },
  );
  assert.ok(broken.success && broken.value && broken.value.length === 2);
  assert.equal(broken.value[0]!.fragment, null);
  assert.equal(broken.value[0]!.frame.position.z, 1.5);
  assert.equal(broken.value[1]!.fragment, "brick-1");
  assert.ok(Math.abs(broken.value[1]!.frame.position.z - (1.5 + 2 * 0.1)) < 1e-12);
});
