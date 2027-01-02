import type { IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";

describe("AutoMovieKinematicsRigAdmission.named", (): void => {
  test("lists named link and joint ids in code-unit order across unrelated rigs and enables pruning unused followers", (): void => {
    for (const staging of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const named = AutoMovieKinematicsRigAdmission.named(staging);
      for (const body of staging.bodies) {
        if (body.rig.type !== "rig") continue;
        const kept = named(body.rig);
        // Sorted strictly in code-unit order with no duplicates.
        for (let i = 1; i < kept.length; ++i)
          assert.ok(kept[i - 1]! < kept[i]!, `${body.id}: unsorted ${kept[i - 1]} >= ${kept[i]}`);
        const admitted = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: body.rig, keep: kept }));
        assert.ok(admitted.links.length >= 1);
      }
    }

    // Custom unrelated rig at small and large scales with an unused follower link.
    for (const scale of [0.05, 25]) {
      const emptyMass = { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } };
      const rig: IAutoMovieRig = {
        type: "rig",
        id: `arm-${scale}`,
        links: [
          { id: "root", mass: emptyMass, solids: [] },
          { id: "leader", mass: emptyMass, solids: [] },
          { id: "follower-unused", mass: emptyMass, solids: [] },
        ],
        joints: [
          {
            id: "j-lead",
            parent: "root",
            child: "leader",
            frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
            },
          },
          {
            id: "j-follow",
            parent: "leader",
            child: "follower-unused",
            frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }],
            },
          },
        ],
        couplings: [{
          type: "table",
          id: "follow-lead",
          leader: { of: "j-lead", axis: "turn" },
          follower: { of: "j-follow", axis: "turn" },
          rows: [{ leader: -90, follower: -90 }, { leader: 90, follower: 90 }],
        }],
      };
      const staging: IAutoMovieStaging = {
        type: "staging",
        id: `stage-${scale}`,
        tolerance: { distance: 1e-3 * scale, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [{ id: "arm", rig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 1 } },
          {
            type: "keys",
            id: "bend",
            body: "arm",
            pace: { type: "keyed" },
            keys: [{ at: { type: "instant", id: "end" }, values: [{ of: "j-lead", axis: "turn", value: 30 }] }],
          },
        ],
      };
      let walks: number = 0;
      const named = AutoMovieKinematicsRigAdmission.named({ ...staging, get statements() { ++walks; return staging.statements; } });
      const kept = named(rig);
      assert.deepEqual(named({ ...rig, joints: [] }), []);
      assert.equal(walks, 1);
      assert.deepEqual(kept, ["j-lead"]);
      const full = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
      const pruned = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig, keep: kept }));
      assert.equal(full.links.length, 3);
      assert.equal(pruned.links.length, 2);
      assert.ok(pruned.whole !== undefined);

      // Even text omitted from the digest can name a follower or its joint.
      for (const id of ["follower-unused", "j-follow"]) {
        const extended: IAutoMovieRig & { extra: { location: string } } = {
          ...rig,
          extra: { location: id },
        };
        const whole: IAutoMovieResolvedRig = acceptStaged(
          AutoMovieKinematicsRigAdmission.admit({ rig: extended }),
        );
        assert.equal(whole.links.length, 3);
        assert.deepEqual(
          acceptStaged(AutoMovieKinematicsRigAdmission.project(whole, kept)),
          whole,
        );
        assert.deepEqual(
          acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: extended, keep: kept })),
          whole,
        );
        const scene: IAutoMovieStaging & { extra: { location: string } } = {
          ...staging,
          extra: { location: id },
        };
        assert.deepEqual(AutoMovieKinematicsRigAdmission.named(scene)(rig), [id, "j-lead"]);
      }

      // project skips full rig validation completely (zero link-mass inertia reads) and matches admit across edit/restore.
      let momentReads = 0;
      const watchedRig: IAutoMovieRig = {
        ...rig,
        links: [
          {
            ...rig.links[0]!,
            mass: {
              mass: 1,
              centre: { x: 0, y: 0, z: 0 },
              get moments() { ++momentReads; return { x: 0.1, y: 0.1, z: 0.1 }; },
              products: { x: 0, y: 0, z: 0 },
            },
          },
          ...rig.links.slice(1),
        ],
      };
      const admittedWatched = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: watchedRig }));
      const admitReads = momentReads;
      assert.ok(admitReads > 0);

      momentReads = 0;
      const projected = acceptStaged(AutoMovieKinematicsRigAdmission.project(admittedWatched, kept));
      assert.equal(momentReads, 0);
      assert.equal(projected.links.length, 2);
      const projectedAll = acceptStaged(AutoMovieKinematicsRigAdmission.project(admittedWatched, ["j-follow"]));
      assert.equal(momentReads, 0);
      assert.equal(projectedAll.links.length, 3);
      const projectedRestored = acceptStaged(AutoMovieKinematicsRigAdmission.project(admittedWatched, kept));
      assert.equal(momentReads, 0);
      assert.deepEqual(projectedRestored, projected);

      // admit({ rig, keep }) validates once via reindexShortRig rather than running a second full readRig pass.
      momentReads = 0;
      const admittedPruned = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: watchedRig, keep: kept }));
      assert.equal(momentReads, admitReads);
      assert.deepEqual(admittedPruned, projected);
    }
  });
});
