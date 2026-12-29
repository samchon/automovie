import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { compileStagingMotion } from "../staging-playing/compileStagingMotion";
import { reportPlayed } from "../staging-playing/reportPlayed";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";

/**
 * Shared slide `r` carrying two independent child slides `u` and `v` (#7890 counterexample):
 *   site U is at x = r + u
 *   site V is at x = r + v (with v capped at 0.1 m)
 */
function createTandemSlideRig(lockU: boolean): IAutoMovieRig {
  return {
    type: "rig",
    id: lockU ? "tandem-locked-u" : "tandem-free-u",
    materials: [{ id: "m" }],
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "carriage", mass: null, solids: [] },
      { id: "branchU", mass: null, solids: [] },
      { id: "branchV", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "r",
        parent: "base",
        child: "carriage",
        frame: TRIAL_ORIGIN,
        motion: {
          type: "axes",
          axes: [{ id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0 }],
        },
      },
      {
        id: "u",
        parent: "carriage",
        child: "branchU",
        frame: TRIAL_ORIGIN,
        motion: {
          type: "axes",
          axes: [{
            id: "x",
            motion: "slide",
            direction: { x: 1, y: 0, z: 0 },
            range: lockU ? { least: 0, most: 0 } : { least: -1, most: 1 },
            rest: 0,
          }],
        },
      },
      {
        id: "v",
        parent: "carriage",
        child: "branchV",
        frame: TRIAL_ORIGIN,
        motion: {
          type: "axes",
          axes: [{ id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -0.1, most: 0.1 }, rest: 0 }],
        },
      },
    ],
    sites: [
      { id: "siteU", on: { type: "link", id: "branchU", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
      { id: "siteV", on: { type: "link", id: "branchV", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
    ],
  };
}

describe("Satisfied-site ancestor guard in tandem constraints (#7890)", (): void => {
  test("retains satisfied r+u=0 while reaching r+v=0.2 with v<=0.1 via (r,u,v)=(0.1,-0.1,0.1)", (): void => {
    const passes = bindPasses();
    const played = compileStagingMotion({
      passes,
      continues: null,
      rig: () => assert.fail("inline rig"),
      staging: {
        ...TRIAL_SETTING,
        id: "tandem-feasible",
        gravity: { x: 0, y: 0, z: 0 },
        end: atMoment("end"),
        bodies: [placeBody("rig", createTandemSlideRig(false), { place: TRIAL_ORIGIN }, true)],
        statements: [
          momentAt("begin", 0),
          momentAt("end", 1),
          // Already satisfied at start (r=0, u=0): siteU stays at world x = 0
          {
            type: "goal",
            id: "keepU",
            when: { type: "moment", at: atMoment("end") },
            aim: {
              type: "frame",
              frame: onBody("rig", "siteU"),
              in: { type: "world" },
              hold: { x: { type: "held", value: 0 } },
            },
          },
          // Requires r + v = 0.2 while v <= 0.1 -> forces r = 0.1, v = 0.1, u = -0.1!
          {
            type: "goal",
            id: "reachV",
            when: { type: "moment", at: atMoment("end") },
            aim: {
              type: "frame",
              frame: onBody("rig", "siteV"),
              in: { type: "world" },
              hold: { x: { type: "held", value: 0.2 } },
            },
          },
        ],
      },
    });
    if (!played.success) assert.fail(JSON.stringify(played.errors));
    const state = AutoMovieKinematicsMotionPlaying.state({
      motion: played.value.motion,
      second: 1,
      side: "left",
    });
    assert.ok(state.success);
    const sample = state.value.bodies[0]!.sample;
    assert.equal(sample.type, "present");
    const [r, u, v] = [sample.values[0]!, sample.values[1]!, sample.values[2]!];
    assert.ok(Math.abs(r + u) <= 1e-3, `r+u must stay 0, got r=${r}, u=${u}`);
    assert.ok(Math.abs(r + v - 0.2) <= 1e-3, `r+v must reach 0.2, got r=${r}, v=${v}`);
    assert.ok(v <= 0.1 + 1e-4, `v must respect cap 0.1, got ${v}`);
  });

  test("fixing u=0 makes r+u=0 and r+v=0.2 (v<=0.1) contradictory and reports a miss", (): void => {
    const passes = bindPasses();
    const played = compileStagingMotion({
      passes,
      continues: null,
      rig: () => assert.fail("inline rig"),
      staging: {
        ...TRIAL_SETTING,
        id: "tandem-contradiction",
        gravity: { x: 0, y: 0, z: 0 },
        end: atMoment("end"),
        bodies: [placeBody("rig", createTandemSlideRig(true), { place: TRIAL_ORIGIN }, true)],
        statements: [
          momentAt("begin", 0),
          momentAt("end", 1),
          {
            type: "goal",
            id: "keepU",
            when: { type: "moment", at: atMoment("end") },
            aim: {
              type: "frame",
              frame: onBody("rig", "siteU"),
              in: { type: "world" },
              hold: { x: { type: "held", value: 0 } },
            },
          },
          {
            type: "goal",
            id: "reachV",
            when: { type: "moment", at: atMoment("end") },
            aim: {
              type: "frame",
              frame: onBody("rig", "siteV"),
              in: { type: "world" },
              hold: { x: { type: "held", value: 0.2 } },
            },
          },
        ],
      },
    });
    assert.ok(played.success);
    const { findings } = reportPlayed(passes, played.value);
    assert.ok(
      findings.some(({ kind }) => kind === "missed"),
      `expected contradiction miss when u=0 is fixed, got ${JSON.stringify(findings)}`,
    );
  });
});
