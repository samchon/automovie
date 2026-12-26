import type {
  IAutoMovieRig,
  IAutoMovieRigMass,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findingsOf } from "../finding-placing/findingsOf";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { impactBody } from "./impactBody";

const ORIGIN = { x: 0, y: 0, z: 0 } as const;
const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;

const NO_MASS: IAutoMovieRigMass = {
  mass: 0,
  centre: ORIGIN,
  moments: ORIGIN,
  products: ORIGIN,
};

describe("impactBody", (): void => {
  test("stiffens zero-mass leaf subtrees while keeping massive subtrees free under impact", (): void => {
    const rig: IAutoMovieRig = {
      type: "rig",
      id: "head-with-eyes-and-arm",
      links: [
        {
          id: "head",
          mass: { mass: 4, centre: ORIGIN, moments: { x: 0.02, y: 0.02, z: 0.02 }, products: ORIGIN },
          solids: [],
        },
        { id: "leftEye", mass: NO_MASS, solids: [] },
        { id: "rightEye", mass: NO_MASS, solids: [] },
        { id: "girdle", mass: NO_MASS, solids: [] },
        {
          id: "arm",
          mass: { mass: 2, centre: { x: 0.15, y: 0, z: 0 }, moments: { x: 0.005, y: 0.02, z: 0.02 }, products: ORIGIN },
          solids: [],
        },
      ],
      joints: [
        {
          id: "leftEye",
          parent: "head",
          child: "leftEye",
          frame: { position: { x: 0.03, y: 0, z: 0.08 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [
              { id: "twist", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -35, most: 35 }, rest: 0 },
              { id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -25, most: 25 }, rest: 0 },
            ],
          },
        },
        {
          id: "rightEye",
          parent: "head",
          child: "rightEye",
          frame: { position: { x: -0.03, y: 0, z: 0.08 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [
              { id: "twist", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -35, most: 35 }, rest: 0 },
              { id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -25, most: 25 }, rest: 0 },
            ],
          },
        },
        {
          id: "girdle",
          parent: "head",
          child: "girdle",
          frame: { position: { x: 0.1, y: -0.1, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [
              { id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -15, most: 15 }, rest: 0 },
            ],
          },
        },
        {
          id: "arm",
          parent: "girdle",
          child: "arm",
          frame: { position: { x: 0.05, y: 0, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [
              { id: "flexion", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -60, most: 60 }, rest: 0 },
            ],
          },
        },
      ],
    };

    const staging: IAutoMovieStaging = {
      type: "staging",
      id: "zero-mass-leaf-impact",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: ORIGIN,
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [
        {
          id: "person",
          rig,
          fixed: true,
          start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } },
        },
      ],
      statements: [
        { type: "instant", id: "end", at: { type: "second", second: 1 } },
      ],
    };

    const passes = bindPasses();
    const opened = readDeclaration({
      passes,
      staging,
      rig: () => {
        throw new Error("unexpected reference");
      },
    });
    assert.ok(opened.success, JSON.stringify(opened));
    const resolvedRig = opened.value.staging.bodies[0]!.rig;
    const written = impactBody(
      { passes, staging: opened.value.staging },
      {
        body: 0,
        root: { position: ORIGIN, rotation: STILL },
        values: new Float64Array(resolvedRig.coordinates.length),
        velocity: { linear: ORIGIN, angular: ORIGIN },
        rates: new Float64Array(resolvedRig.coordinates.length),
      },
      () => false,
    );
    assert.ok(written.success, JSON.stringify(written));

    const stateByJoint = new Map<string, string[]>();
    written.value.joints.forEach(({ coordinate }, index) => {
      const of = resolvedRig.coordinates[coordinate]!.of;
      const list = stateByJoint.get(of) ?? [];
      list.push(written.value.body.freedoms[index]!.state);
      stateByJoint.set(of, list);
    });
    assert.deepEqual(stateByJoint.get("leftEye"), ["stiff", "stiff"]);
    assert.deepEqual(stateByJoint.get("rightEye"), ["stiff", "stiff"]);
    assert.deepEqual(stateByJoint.get("girdle"), ["free"]);
    assert.deepEqual(stateByJoint.get("arm"), ["free"]);

    const armLink = resolvedRig.links.findIndex(({ id }) => id === "arm");
    const impact = AutoMoviePhysicsImpact.resolve({
      bodies: [written.value.body],
      touches: [
        {
          statement: 0,
          a: { body: 0, link: armLink, answers: true },
          b: { body: -1, link: 0, answers: false },
          point: { x: 0.3, y: -0.1, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          response: { friction: 0.5, restitution: 0, compliance: 0, stated: true },
        },
      ],
      joins: [],
      pushes: [],
    });
    assert.equal(impact.success, true, JSON.stringify(impact));
    assert.deepEqual(findingsOf(impact), []);
  });
});
