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
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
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
  test("overlapping bound tolerances keep the correct sign at each end and free the middle", () => {
    for (const motion of ["slide", "turn"] as const) for (const x of [-1, 1]) {
      const most = motion === "slide" ? 0.0008 : 0.3;
      const mass = { ...NO_MASS, mass: 1, moments: { x: 1, y: 1, z: 1 } };
      const rig: IAutoMovieRig = {
        type: "rig", id: "rail",
        links: ["base", "load"].map((id) => ({ id, mass, solids: [] })),
        joints: [{
          id: "joint", parent: "base", child: "load", frame: { position: ORIGIN, rotation: STILL },
          motion: { type: "axes", axes: [{
            id: "move", motion, direction: { ...ORIGIN, x }, range: { least: 0, most }, rest: 0,
          }] },
        }],
      };
      const timed = timeStaging({
        ...TRIAL_SETTING, tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.001, angle: 0.5 },
        id: "rail", end: atMoment("end"), bodies: [placeBody("rail", rig, {}, true)],
        statements: [momentAt("begin", 0), momentAt("end", 1)],
      });
      for (const [value, state] of [[0, "least"], [most / 2, "free"], [most, "most"]] as const)
        for (const locked of [false, true]) {
          const result = impactBody(timed, {
            body: 0, root: { position: ORIGIN, rotation: STILL },
            values: Float64Array.of(value), velocity: null, rates: null,
          }, () => locked);
          assert.ok(result.success);
          const { body } = result.value;
          assert.equal(body.freedoms[0]!.axis.x, x);
          assert.equal(body.freedoms[0]!.state, locked ? "stiff" : state);
          for (const sign of [-1, 1]) {
            const impulse = { ...ORIGIN, x: sign * x };
            const answer = AutoMoviePhysicsImpact.resolve({
              bodies: [body], joins: [], touches: [],
              pushes: [{
                on: { body: 0, link: 1, answers: true }, point: ORIGIN,
                impulse: motion === "slide" ? impulse : ORIGIN,
                moment: motion === "turn" ? impulse : null,
              }],
            });
            assert.ok(answer.success);
            const blocked = locked || (state === "least" && sign < 0) || (state === "most" && sign > 0);
            const wanted = blocked ? 0 : sign * (motion === "slide" ? 1 : 180 / Math.PI);
            assert.ok(Math.abs(answer.value.bodies[0]!.rates[0]! - wanted) <= 1e-10);
          }
        }
    }
  });

  test.each([32, 64])("an impact reads %d link declarations once along a chain", (count) => {
    const links = Array.from({ length: count }, (_, i) => ({
      id: `link${i}`, mass: i === 0 ? { ...NO_MASS, mass: 1 } : NO_MASS, solids: [],
    }));
    const rig: IAutoMovieRig = {
      type: "rig", id: "chain", links,
      joints: links.slice(1).map(({ id }, i) => ({
        id, parent: links[i]!.id, child: id, frame: { position: ORIGIN, rotation: STILL },
        motion: { type: "axes", axes: [{
          id: "turn", motion: "turn", direction: { ...ORIGIN, x: 1 }, range: { least: -90, most: 90 }, rest: 0,
        }] },
      })),
    };
    const { staging, passes } = timeStaging({
      ...TRIAL_SETTING, id: "chain", end: atMoment("end"),
      bodies: [placeBody("chain", rig, {}, true)], statements: [momentAt("begin", 0), momentAt("end", 1)],
    });
    const pose = {
      body: 0, root: { position: ORIGIN, rotation: STILL }, values: new Float64Array(count - 1),
      velocity: null, rates: null,
    };
    const body = staging.bodies[0]!;
    let reads = 0;
    const counted = links.map((link) => ({ ...link, get id() { ++reads; return link.id; } }));
    const watched = { ...body, rig: { ...body.rig, rig: { ...rig, links: counted } } };
    const result = impactBody({ passes, staging: { ...staging, bodies: [watched] } }, pose, () => false);
    assert.ok(result.success);
    assert.deepEqual(result, impactBody({ staging, passes }, pose, () => false));
    assert.equal(result.value.body.freedoms.length, count - 1);
    assert.ok(result.value.body.freedoms.every(({ state }) => state === "stiff"));
    assert.equal(reads, count);
    // A small mass at the very last link frees every ancestor, except a held joint.
    const loaded = links.map((link, i) => i === count - 1
      ? { ...link, mass: { ...NO_MASS, mass: 0.125 } } : link);
    const changed = { ...body, rig: { ...body.rig, rig: { ...rig, links: loaded } } };
    const released = impactBody({ passes, staging: { ...staging, bodies: [changed] } }, pose, (axis) => axis === 0);
    assert.ok(released.success);
    assert.equal(released.value.links.at(-1)!.mass, 0.125);
    assert.deepEqual(released.value.body.freedoms.map(({ state }) => state),
      ["stiff", ...Array.from({ length: count - 2 }, () => "free")]);
    assert.deepEqual(impactBody({ staging, passes }, pose, () => false), result);
  });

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
