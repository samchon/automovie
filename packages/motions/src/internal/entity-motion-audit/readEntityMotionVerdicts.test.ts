import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { readEntityMotionVerdicts } from "./readEntityMotionVerdicts";

function boxEntity(): {
  entity: IAutoMovieEntity<"base">;
  model: IAutoMovieModel;
  shape: IAutoMoviePhysicalShape;
} {
  const identity = AutoMovieEngineQuaternion.identity();
  const shape: IAutoMoviePhysicalShape = {
    id: "hull",
    kind: "sphere",
    material: "rigid",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    radius: 0.1,
  };
  const entity: IAutoMovieEntity<"base"> = {
    id: "crate",
    profile: null,
    rig: {
      id: "crate",
      bones: [
        {
          bone: "base",
          parent: null,
          rest: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: identity,
            scale: { x: 1, y: 1, z: 1 },
          },
          joint: { type: "fixed" },
        },
      ],
    },
    bodies: [
      {
        link: "base",
        body: { mass: 1, centerOfMass: null },
        parts: ["hull"],
        shapes: [shape],
      },
    ],
    sites: [],
    slots: [],
    effectors: [
      {
        id: "foot",
        kind: "foot",
        link: "base",
        contact: { position: { x: 0, y: -0.1, z: 0 }, rotation: identity },
        chain: [],
      },
    ],
  };
  const model: IAutoMovieModel = {
    id: "crate",
    name: null,
    origin: "generated",
    parts: [
      {
        id: "hull",
        name: null,
        geometry: {
          type: "primitive",
          shape: { type: "sphere", radius: 0.1 },
        },
        material: null,
        attachedBone: null,
        transform: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: identity,
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
  };
  return { entity, model, shape };
}

describe("readEntityMotionVerdicts", () => {
  test("passes a smooth planted trajectory and flags floor penetration, super-gravity pull, jump, slip and lift", () => {
    const { entity, model, shape } = boxEntity();
    const identity = AutoMovieEngineQuaternion.identity();

    function makePlan(
      at: (t: number) => { x: number; y: number; z: number },
    ): IAutoMovieMotionEntityPlan<"base"> {
      return {
        entity,
        start: 0,
        end: 1,
        rate: () => null,
        instants: [],
        cycles: [],
        pose: (t: number): IAutoMovieMotionPose<"base"> => ({
          root: { position: at(t), rotation: identity },
          links: {},
          travels: {},
        }),
      };
    }

    const cleanReport = readEntityMotionVerdicts(
      {
        subject: "crate",
        plan: makePlan(() => ({ x: 0, y: 0.1, z: 0 })),
        model,
        shapes: [shape],
        stances: [{ effector: "foot", start: 0, end: 1 }],
      },
      4,
    );
    assert.equal(cleanReport.clean, true);
    assert.deepEqual(cleanReport.findings, []);

    // Sphere of radius 0.1 at y = 0.02 sinks 0.08 m below y = 0 floor; step at t >= 0.5 teleports x by +0.5 m and lifts y to 0.3 m; sharp spike at t = 0.25 exceeds g downward acceleration.
    const violating = readEntityMotionVerdicts(
      {
        subject: "crate",
        plan: makePlan((t: number) => {
          if (Math.abs(t - 0.25) < 0.01) return { x: 0, y: 1.5, z: 0 };
          return t < 0.5 ? { x: 0, y: 0.02, z: 0 } : { x: 0.5, y: 0.3, z: 0 };
        }),
        model,
        shapes: [shape],
        rate: 20,
        stances: [{ effector: "foot", start: 0, end: 1 }],
      },
      4,
    );
    assert.equal(violating.clean, false);
    const checks = new Set(violating.findings.map((f) => f.check));
    assert.ok(checks.has("floor"));
    assert.ok(checks.has("jump"));
    assert.ok(checks.has("pull"));
    assert.ok(checks.has("slip"));
    assert.ok(checks.has("lift"));

    const floorFinding = violating.findings.find((f) => f.check === "floor")!;
    assert.ok(Math.abs(floorFinding.value - 0.08) <= 1e-6);
    assert.equal(floorFinding.limit, AutoMovieEngineFilmTolerance.RIGID);
    const pullFinding = violating.findings.find((f) => f.check === "pull")!;
    assert.ok(pullFinding.value > AutoMovieEngineGravity.STANDARD);
  });
});
