import type {
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsStagingPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { types } from "node:util";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { versionOf } from "../records/versionOf";
import { readStaging } from "../staging/readStaging";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { registerPasses } from "./registerPasses";
import { registerStaging } from "./registerStaging";

function placeAt(x: number, z: number): IAutoMovieRigidTransform {
  return { ...TRIAL_ORIGIN, position: { x, y: 0, z } };
}

/** Small hinged rig carrying an internal `apart` relation between two solid-bearing links. */
function guardedActorRig(id: string): IAutoMovieRig {
  const row = createRowRig(id, ["hinge"]);
  return {
    ...row,
    materials: [{ id: "steel" }],
    links: row.links.map((link, index) => ({
      ...link,
      solids: [
        {
          kind: "sphere",
          id: `ball-${index}`,
          material: "steel",
          radius: 0.08,
          transform: { ...TRIAL_ORIGIN, position: { x: index * 0.5, y: 0, z: 0 } },
        },
      ],
    })),
    relations: [
      {
        type: "apart",
        id: "self-gap",
        a: ["root"],
        b: ["hingeLink"],
        gap: 0.1,
        tolerance: 0.001,
      },
    ],
  };
}

function phasePoseGroup(
  id: string,
  body: string,
  travel: number,
  swingAngle: number,
): IAutoMovieStagingGroup {
  return {
    type: "group",
    id,
    statements: [
      {
        type: "instant",
        id: "begin",
        bounds: [{ after: { type: "instant", id: "start" }, least: 0, most: 0 }],
      },
      {
        type: "group",
        id: "cycle",
        statements: [],
      },
    ],
    phasePose: {
      body,
      from: "begin",
      end: "done",
      into: "cycle",
      duration: 2,
      travel,
      repeat: {
        count: 2,
        cycle: [
          {
            weight: 1,
            advance: 1,
            keys: [
              {
                name: "mid",
                phase: 0.5,
                root: { progress: 0.5, offset: { y: 0.03 } },
                channels: [{ of: "hinge", axis: "turn", value: swingAngle }],
              },
              {
                name: "end",
                phase: 1,
                root: { progress: 1 },
                channels: [{ of: "hinge", axis: "turn", value: 0 }],
              },
            ],
          },
        ],
      },
    },
  };
}

function makePhasePoseStaging(options: {
  readonly travel1: number;
  readonly angle1: number;
  readonly insertInstant?: boolean;
  readonly reverseActors?: boolean;
}): IAutoMovieStaging {
  const actorRig: IAutoMovieRig = guardedActorRig("actorRig");
  const floor = placeBody(
    "floor",
    createBlockRig({ id: "floor", mass: null, half: { x: 8, y: 0.5, z: 8 }, sites: [] }),
    { place: placeAt(0, 0) },
    true,
  );
  const actors = [
    placeBody("actor-0", actorRig, { place: placeAt(0, 0) }),
    placeBody("actor-1", actorRig, { place: placeAt(2, 0) }),
  ];
  const groups = [
    phasePoseGroup("actor-0-walk", "actor-0", 1.0, 20),
    phasePoseGroup("actor-1-walk", "actor-1", options.travel1, options.angle1),
  ];
  if (options.reverseActors) {
    actors.reverse();
    groups.reverse();
  }
  return {
    ...TRIAL_SETTING,
    id: "phase-pose-reuse",
    clearance: null,
    end: atMoment("stop"),
    bodies: [floor, ...actors],
    statements: [
      momentAt("start", 0),
      ...(options.insertInstant ? [momentAt("unrelated", 0.25)] : []),
      momentAt("stop", 2),
      ...groups,
    ],
  };
}

function sampleBody(
  staging: ReturnType<AutoMovieCompiler["staging"]["compile"]>,
  bodyId: string,
  seconds: readonly number[],
): readonly (readonly number[])[] {
  assert.ok(staging.success && staging.value !== null);
  const prepared = AutoMovieKinematicsMotionPlaying.prepare({
    motion: staging.value.motion,
  });
  assert.ok(prepared.success);
  const bodyIndex: number = staging.value.motion.bodies.findIndex(
    ({ id }) => id === bodyId,
  );
  assert.ok(bodyIndex >= 0);
  return seconds.map((second) => {
    const sample = prepared.value.read({ second }).bodies[bodyIndex]!;
    assert.equal(sample.type, "present");
    return [...sample.frames.slice(0, 7), ...sample.values];
  });
}

describe("Pure phasePose edit reuse and cold-compile work guards", (): void => {
  test("editing one actor on a pure phasePose staging with rig.relations runs zero clearances or base checks and matches fresh bit-for-bit", (): void => {
    const original = makePhasePoseStaging({ travel1: 1.0, angle1: 20 });
    const distance = makePhasePoseStaging({ travel1: 1.2, angle1: 20 });
    const mark = makePhasePoseStaging({ travel1: 1.0, angle1: 30 });
    const inserted = makePhasePoseStaging({ travel1: 1.0, angle1: 20, insertInstant: true });
    const reversed = makePhasePoseStaging({ travel1: 1.0, angle1: 20, reverseActors: true });

    const counts = new Map<string, number>();
    const resetCounts = (): void => counts.clear();
    const countOf = (name: string): number => counts.get(name) ?? 0;

    using session = new AutoMovieCompiler({
      brands: types,
      observe({ name, type }) {
        if (type === "execute" || type === "service")
          counts.set(name, (counts.get(name) ?? 0) + 1);
      },
    });

    const sampleSeconds: readonly number[] = [0, 0.5, 1.0, 1.5, 2.0];
    const initial = session.staging.compile({ staging: original });
    assert.ok(initial.success && initial.value !== null);
    assert.equal(countOf("stagingCompilation.clearances"), 0);
    assert.equal(countOf("stagingCompilation.rigClearance"), 0);
    assert.equal(countOf("stagingCompilation.clearanceAssembly"), 0);
    assert.equal(countOf("stagingCompilation.check"), 0);
    assert.equal(countOf("stagingCompilation.pose"), 0);
    const initialActor0 = sampleBody(initial, "actor-0", sampleSeconds);

    for (const [label, edited] of [
      ["distance", distance],
      ["mark", mark],
      ["insert", inserted],
      ["reverse", reversed],
    ] as const) {
      resetCounts();
      const retained = session.staging.compile({ staging: edited });
      assert.ok(retained.success && retained.value !== null, label);
      assert.equal(countOf("stagingCompilation.clearances"), 0, `${label}: clearances`);
      assert.equal(countOf("stagingCompilation.rigClearance"), 0, `${label}: rigClearance`);
      assert.equal(countOf("stagingCompilation.clearanceAssembly"), 0, `${label}: clearanceAssembly`);
      assert.equal(countOf("stagingCompilation.check"), 0, `${label}: check`);
      assert.equal(countOf("stagingCompilation.pose"), 0, `${label}: pose`);

      // Untouched actor-0 stays bit-for-bit identical across edits.
      assert.deepEqual(sampleBody(retained, "actor-0", sampleSeconds), initialActor0, label);

      // Retained edit matches fresh compilation bit-for-bit.
      using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
      const expected = fresh.staging.compile({ staging: structuredClone(edited) });
      assert.deepEqual(retained, expected, label);

      // Undo restores original with zero recomputed clearances or checks.
      resetCounts();
      const undone = session.staging.compile({ staging: structuredClone(original) });
      assert.deepEqual(undone, initial, `${label}: undo`);
      assert.equal(countOf("stagingCompilation.clearances"), 0, `${label}: undo clearances`);
      assert.equal(countOf("stagingCompilation.check"), 0, `${label}: undo check`);
    }

    // Control: disabling canPlayBase forces the ordinary path, which runs clearances and checks.
    const play = AutoMovieKinematicsStagingPlaying.play;
    using spy = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play").mockImplementation((input) =>
      play({ ...input, passes: { ...input.passes, canPlayBase: () => false } }),
    );
    const controlCounts = new Map<string, number>();
    using control = new AutoMovieCompiler({
      brands: types,
      observe({ name, type }) {
        if (type === "execute" || type === "service")
          controlCounts.set(name, (controlCounts.get(name) ?? 0) + 1);
      },
    });
    const controlRes = control.staging.compile({ staging: structuredClone(distance) });
    assert.ok(controlRes.success && controlRes.value !== null);
    assert.ok(spy.mock.calls.length > 0);
    assert.ok((controlCounts.get("stagingCompilation.clearances") ?? 0) > 0);
    assert.ok((controlCounts.get("stagingCompilation.check") ?? 0) > 0);
  });

  test("readStaging marks deeply immutable shells so active requests encode staging once across passes", (): void => {
    const staging = makePhasePoseStaging({ travel1: 1.0, angle1: 20 });
    const db = createDatabase({ brands: types });
    try {
      assert.ok(db.submit("", [staging]).success);
      read(db, (context) => {
        const member = context.member("staging", staging.id);
        assert.ok(member);
        const marked: object[] = [];
        const immutableStaging = readStaging(member, false, (item) => {
          marked.push(item);
          db.store.immutable.add(item);
        });
        assert.ok(Object.isFrozen(immutableStaging));
        assert.ok(Object.isFrozen(immutableStaging.bodies));
        assert.ok(Object.isFrozen(immutableStaging.statements));
        assert.ok(marked.includes(immutableStaging));
        assert.ok(marked.includes(immutableStaging.bodies));
        assert.ok(marked.includes(immutableStaging.statements));

        // First versionOf populates store.activeEncodedParts for immutableStaging.
        const first = versionOf({ unit: staging.id, staging: immutableStaging }, db.store);
        assert.ok(db.store.activeEncodedParts?.has(immutableStaging));
        assert.equal(versionOf({ unit: staging.id, staging: immutableStaging }, db.store), first);
        // Control: an unmarked mutable clone is NOT cached in activeEncodedParts.
        const mutableClone = structuredClone(immutableStaging);
        versionOf({ unit: staging.id, staging: mutableClone }, db.store);
        assert.equal(db.store.activeEncodedParts?.has(mutableClone), false);
      });
    } finally {
      db.close();
    }
  });

  test("stagingCompilation.report omits derived reads from its content key while preserving exact report results", (): void => {
    const staging = makePhasePoseStaging({ travel1: 1.0, angle1: 20 });
    const db = createDatabase({ brands: types });
    try {
      const records = AutoMovieCompilerRecording.create({ registry: db });
      const passes = registerPasses(records);
      const staged = registerStaging(
        {
          records,
          rig: () => assert.fail("Inline rigs only."),
        },
        passes,
        undefined,
        undefined,
        undefined,
        undefined,
        (item) => {
          (db.store.trustedPlain ??= new WeakSet()).add(item);
        },
        (item) => {
          db.store.immutable.add(item);
        },
      );
      assert.ok(db.submit("", [staging]).success);
      const compiled = read(db, (context) =>
        staged.compile(context, { id: staging.id, scope: [], continues: null }),
      );
      assert.ok(compiled.success && compiled.value !== null);

      const reportRecord = [...db.store.records.values()].find(
        ({ query }) => query.name === "stagingCompilation.report",
      );
      assert.ok(reportRecord !== undefined);
      const ownedInput = reportRecord.key.input as {
        readonly props: { readonly reads?: unknown; readonly staging: unknown };
      };
      assert.equal(ownedInput.props.reads, undefined);
      assert.ok(ownedInput.props.staging !== undefined);

      // Fresh compiler produces bit-for-bit identical compilation.
      using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
      const expected = fresh.staging.compile({ staging: structuredClone(staging) });
      assert.deepEqual(compiled.value, expected.value);
    } finally {
      db.close();
    }
  });
});
