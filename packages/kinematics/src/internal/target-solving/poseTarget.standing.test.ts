import type { IAutoMovieDirections, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { poseTarget } from "./poseTarget";

test("a supported boom reaches by its hinge first, including when the support continues", () => {
  const arm = createReachRig("arm", ["y"], 1, 0);
  const weight = createBlockRig({ id: "weight", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const rig: IAutoMovieRig = {
    ...arm,
    links: arm.links.map((link, i) => i ? link : { ...link, mass: weight.links[0]!.mass }),
  };
  const open = { type: "open" } as const;
  withTimed({
    ...TRIAL_SETTING, id: "supported", end: atMoment("end"),
    bodies: [placeBody("arm", rig)],
    statements: [
      momentAt("start", 0), momentAt("reach", 1), momentAt("end", 2),
      {
        type: "relation", id: "seat", during: spanOf(atMoment("start")),
        meet: "frames", a: TRIAL_WORLD, b: onBody("arm", "h0Link"),
        hold: { turnX: open, turnY: open, turnZ: open },
      },
      goalOnPlace("target", atMoment("reach"), onBody("arm", "tip"), { x: 1, y: 0, z: 0 }),
    ],
  }, (timed) => {
    const base = acceptStaged(layBase(timed));
    const goal = timed.staging.statements.findIndex(({ statement }) => statement.id === "target");
    const support: AutoMovieKinematicsPoseSolve.IMassPlace = {
      bodies: Int32Array.of(0), centre: [null, null, null], velocity: null,
      edges: [{ normal: { x: 1, y: 0, z: 0 }, most: 0.1 }],
      rank: AutoMovieKinematicsStagingReading.defaultRank({ of: "balance" }),
    };
    for (const source of ["change", "steady", "velocity", "absent"] as const) {
      const roots: boolean[] = [];
      const answer = acceptStaged(poseTarget({
        ...timed,
        passes: { ...timed.passes, solvePose: (unit, request) => {
          // narrowPose renumbers statements in the part submitted to solvePose.
          if (request.part.statements.some((number) =>
            request.staging.statements[number]!.statement.id === "target"))
            roots.push(request.part.unknowns.some((item) => item.body === 0 && item.root));
          return timed.passes.solvePose(unit, request);
        } },
      }, base, {
        second: 1, statements: [goal], roots: [0],
        open: [{ body: 0, root: true, coordinates: Int32Array.of(0) }],
      }, [], [], source === "absent" ? [] : [{
        ...support, velocity: source === "velocity" ? TRIAL_ORIGIN.position : null,
      }], [], undefined, new Set(source === "change" ? [0] : [])));
      assert.ok(answer);
      assert.equal(roots[0], source === "velocity" || source === "absent", source);
      assert.ok(roots.includes(true), "the full pose is still checked");
      if (source === "change" || source === "steady") {
        const pose = answer.knot.pose.bodies[0]!;
        near(pose.values[0]!, 90, TRIAL_SETTING.tolerance.angle, "hinge");
        near(pose.root.rotation.y, 0, TRIAL_SETTING.tolerance.distance, "base");
      }
    }
  });
});

test.each(["fixed", "kept", "partial"] as const)(
  "a supported boom reaches from a %s pin before a mass preview",
  (mode) => {
    const start = atMoment("start");
    const kept = { type: "kept" as const, at: start };
    const hold: IAutoMovieDirections = mode === "kept"
      ? { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept }
      : mode === "partial" ? { turnY: { type: "open" } } : {};
    withTimed({
      ...TRIAL_SETTING, id: "pinned", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0))],
      statements: [
        momentAt("start", 0), momentAt("reach", 1), momentAt("end", 2),
        {
          type: "relation", id: "seat", during: spanOf(start), hold,
          meet: "frames", a: TRIAL_WORLD, b: onBody("arm", "h0Link"),
        },
        goalOnPlace("target", atMoment("reach"), onBody("arm", "tip"), { x: 1, y: 0, z: 1 }),
      ],
    }, (timed) => {
      const roots: boolean[] = [];
      const base = acceptStaged(layBase(timed));
      const goal = timed.staging.statements.findIndex(({ statement }) => statement.id === "target");
      const answer = acceptStaged(poseTarget({
        ...timed,
        passes: { ...timed.passes, solvePose: (unit, request) => {
          if (request.part.statements.some((number) =>
            request.staging.statements[number]!.statement.id === "target"))
            roots.push(request.part.unknowns.some(({ body, root }) => body === 0 && root));
          return timed.passes.solvePose(unit, request);
        } },
      }, base, {
        second: 1, statements: [goal], roots: [0],
        open: [{ body: 0, root: true, coordinates: Int32Array.of(0, 1) }],
      }, [], [], []));
      assert.ok(answer);
      assert.equal(roots[0], mode === "partial");
      assert.ok(roots.includes(true));
      if (mode !== "partial") {
        const pose = answer.knot.pose.bodies[0]!;
        near(pose.values[1]!, 90, TRIAL_SETTING.tolerance.angle, "outer hinge");
        near(pose.values[0]!, 0, TRIAL_SETTING.tolerance.angle, "held hinge");
      }
    });
  },
);

test("a standing trial that misses support balance opens the root and does not lock the limb", () => {
  const arm = createReachRig("arm", ["y"], 1, 0);
  const weight = createBlockRig({ id: "weight", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const rig: IAutoMovieRig = {
    ...arm,
    links: arm.links.map((link, i) => (i === 0 ? { ...link, mass: weight.links[0]!.mass } : link)),
  };
  const open = { type: "open" } as const;
  withTimed({
    ...TRIAL_SETTING, id: "unbalanced-standing", end: atMoment("end"),
    bodies: [placeBody("arm", rig)],
    statements: [
      momentAt("start", 0), momentAt("reach", 1), momentAt("end", 2),
      {
        type: "relation", id: "seat", during: spanOf(atMoment("start")),
        meet: "frames", a: TRIAL_WORLD, b: onBody("arm", "h0Link"),
        hold: { x: open, z: open, turnX: open, turnY: open, turnZ: open },
      },
      goalOnPlace("target", atMoment("reach"), onBody("arm", "tip"), { x: 1, y: 0, z: 0 }),
    ],
  }, (timed) => {
    const base = acceptStaged(layBase(timed));
    const goal = timed.staging.statements.findIndex(({ statement }) => statement.id === "target");
    // Support requires root mass x >= 0.4, so the fixed-root pose at x = 0 misses statement -1
    // even while meeting the tip target by turning h0 to 90 degrees.
    const support: AutoMovieKinematicsPoseSolve.IMassPlace = {
      bodies: Int32Array.of(0), centre: [null, null, null], velocity: null,
      edges: [{ normal: { x: -1, y: 0, z: 0 }, most: -0.4 }],
      rank: AutoMovieKinematicsStagingReading.defaultRank({ of: "balance" }),
    };
    const units: string[] = [];
    const answer = acceptStaged(poseTarget({
      ...timed,
      passes: {
        ...timed.passes,
        solvePose: (unit, request) => {
          units.push(unit);
          return timed.passes.solvePose(unit, request);
        },
      },
    }, base, {
      second: 1, statements: [goal], roots: [0],
      open: [{ body: 0, root: true, coordinates: Int32Array.of(0) }],
    }, [], [], [support]));
    assert.ok(answer);
    assert.equal(units.length, 2, `the root is held in one question and open in one: ${JSON.stringify(units)}`);
    const pose = answer.knot.pose.bodies[0]!;
    // The root comes nearer to the mark, so a hinge that stayed at 90 degrees would pass it.
    assert.ok(Math.abs(pose.values[0]! - 90) > TRIAL_SETTING.tolerance.angle, `the hinge stays at ${pose.values[0]}`);
    assert.ok(pose.root.position.x >= 0.4 - TRIAL_SETTING.tolerance.distance, `root.x ${pose.root.position.x} must enter support`);
    assert.ok(answer.knot.parts.every(({ answers }) => answers.every(({ outcome }) => outcome.type === "met")));
  });
});
