import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../internal/test/askPose";
import { drawChain } from "../internal/test/drawChain";
import { prepareSolids } from "../internal/test/prepareSolids";
import { stateBodies } from "../internal/test/stateBodies";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { atMoment } from "../internal/test/trial/atMoment";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { AutoMovieKinematicsPoseSolve } from "./AutoMovieKinematicsPoseSolve";

test.each(["slide", "turn"] as const)(
  "counting contact work leaves the full pose and findings unchanged for a %s",
  (motion) => {
    const member = drawChain("member", [{
      length: 0.1,
      ...(motion === "slide" ? { motion: {
        type: "axes" as const, axes: [{
          id: "travel", motion, direction: { x: 0, y: 0, z: 1 },
          range: { least: 0, most: 0.1 }, rest: 0,
        }],
      } } : {}),
      solids: [{
        kind: "sphere", id: "pad", material: "steel", radius: 0.02,
        transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0 } },
      }],
    }]);
    const block = createBlockRig({
      id: "block", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: null, sites: [],
    });
    const stated = stateBodies({
      bodies: [
        { rig: member, fixed: true },
        { rig: block, fixed: true, place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0.11 } } },
      ],
      statements: [{
        type: "goal", id: "touch", when: { type: "moment", at: atMoment("start") },
        aim: {
          type: "measure",
          measure: { type: "clearance", a: { bodies: ["member"] }, b: { bodies: ["block"] } },
          within: { most: 0 }, tolerance: 0.001,
        },
      }],
    });
    const pair = { a: ["member", "link-1"], b: ["block", "blockBody"], gap: 0 } as const;
    const solids = prepareSolids(stated.staging, [
      { ...pair, statement: stated.numbers.get("touch")!, rank: 1000 },
      { ...pair, rank: 200 },
    ], 0.0025);
    const props = askPose(stated, { solids });
    const plain = AutoMovieKinematicsPoseSolve.solve(props);
    assert.ok(plain.success, JSON.stringify(plain));
    // The kept margin at rank 200 precedes the requested contact at rank 1000.
    assert.deepEqual(plain.value.answers.map(({ pair, outcome }) => [pair, outcome.type]), [[1, "met"], [0, "met"]]);

    // Count on private inputs to a separate solve. No compiler or service is replaced.
    const counts = { rotations: 0, fixed: 0, positions: 0, states: 0, gathered: 0, girths: 0 };
    const { staging, part } = props;
    const gathered = new Map<number, number>();
    const bodies = staging.bodies.map((body, index) => {
      const resolved = body.rig;
      const { rig } = resolved;
      if (!rig.joints?.length) return body;
      const moving = new Set<number>();
      for (const unknown of part.unknowns) {
        if (unknown.body !== index) continue;
        if (unknown.root) moving.add(0);
        for (const coordinate of unknown.coordinates)
          moving.add(resolved.coordinates[coordinate]!.link);
      }
      const movingJoints = new Set<number>();
      for (const [link, { parent, joint }] of resolved.links.entries()) {
        if (moving.has(parent)) moving.add(link);
        if (moving.has(link)) movingJoints.add(joint);
      }
      const joints = rig.joints.map((joint, number) => {
        const { position, rotation } = joint.frame;
        return {
          ...joint,
          frame: {
            position: { ...position, get x() { ++counts.positions; return position.x; } },
            rotation: {
              ...rotation,
              get w() {
                ++counts.rotations;
                if (!movingJoints.has(number)) ++counts.fixed;
                return rotation.w;
              },
            },
          },
        };
      });
      return { ...body, rig: { ...resolved, rig: { ...rig, joints } } };
    });
    // Each gathered convex solid reads its core once. The capsule bound in
    // searchCores reads both girths, even if it proves the pair too far away.
    const cores = solids.bodies.cores.map((row, link) => {
      const observed = row.map((core) => core === null ? null : {
        ...core,
        get girth() {
          ++counts.girths;
          return core.girth;
        },
      });
      const result = observed.slice();
      for (const [index, core] of observed.entries())
        Object.defineProperty(result, index, {
          enumerable: true,
          get() {
            ++counts.gathered;
            gathered.set(link, (gathered.get(link) ?? 0) + 1);
            return core;
          },
        });
      return result;
    });
    const counted = AutoMovieKinematicsPoseSolve.solve({
      ...props,
      staging: { ...staging, bodies },
      solids: {
        ...solids,
        get slack() { ++counts.states; return solids.slack; },
        bodies: { ...solids.bodies, cores },
      },
    });
    assert.deepEqual(counted, plain);
    const detail = JSON.stringify({ counts, gathered: [...gathered], rounds: counted.value.rounds });
    assert.ok(counts.states > 0 && counts.gathered > 0 && counts.girths > 0, detail);
    assert.equal(counts.girths % 2, 0, detail);
    assert.ok(counts.rotations >= counts.fixed && counts.positions >= counts.rotations, detail);
    // Each state may gather each of the two solids once for the shared directed pair.
    assert.equal(gathered.size, 2, detail);
    for (const reads of gathered.values()) assert.ok(reads <= counts.states, detail);
  },
);
