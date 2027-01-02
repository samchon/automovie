import type {
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsStagingPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { types } from "node:util";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { freezePlain } from "../records/freezePlain";
import { versionOf } from "../records/versionOf";
import { readStaging } from "../staging/readStaging";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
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

  test("stripLocation preserves props.rig identity when location is absent and strips it when present", (): void => {
    const baseRig: IAutoMovieRig = createRowRig("identity-rig", ["j0", "j1"]);
    freezePlain(baseRig);
    const locatedRig: IAutoMovieRig = {
      ...baseRig,
      location: { file: "rig.ts", line: 10, column: 2 },
    };
    freezePlain(locatedRig);
    const admitSpy = vi.spyOn(AutoMovieKinematicsRigAdmission, "admit");
    const db = createDatabase({ brands: types });
    try {
      const records = AutoMovieCompilerRecording.create({ registry: db });
      const passes = registerPasses(records);
      read(db, (context) => {
        const services = passes(context);
        admitSpy.mockClear();
        const plain = services.admitRig("identity-rig", { rig: baseRig });
        assert.ok(plain.success && plain.value !== null);
        assert.equal(admitSpy.mock.calls.length, 1);
        assert.equal(admitSpy.mock.calls[0]![0].rig, baseRig);

        admitSpy.mockClear();
        const withLoc = services.admitRig("identity-rig", { rig: locatedRig });
        assert.ok(withLoc.success && withLoc.value !== null);
        // Same structural rig without location hits canonicalRig cache with zero re-admission.
        assert.equal(admitSpy.mock.calls.length, 0);
        assert.equal(withLoc.value, plain.value);
      });
    } finally {
      admitSpy.mockRestore();
      db.close();
    }
  });

  test("warm compiler reuses declaration-backed rigReading.rig across unseen inline staging overlays and invalidates on rig edit", (): void => {
    const rigV1: IAutoMovieRig = createRowRig("shared-decl-rig", ["hinge"]);
    const rigV2: IAutoMovieRig = createRowRig("shared-decl-rig", ["hinge", "tip"]);
    const makeInlineStaging = (id: string, angle: number): IAutoMovieStaging => ({
      ...TRIAL_SETTING,
      id,
      end: atMoment("end"),
      bodies: [
        {
          id: "actor",
          rig: { type: "reference", target: "rig", id: "shared-decl-rig" },
          fixed: true,
          start: { in: { type: "world" }, place: placeAt(0, 0) },
        },
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        baseOf("turn", "actor", spanOf(atMoment("begin"), atMoment("end")), [
          { at: atMoment("begin"), values: [{ of: "hinge", axis: "turn", value: 0, rate: 0 }] },
          { at: atMoment("end"), values: [{ of: "hinge", axis: "turn", value: angle, rate: 0 }] },
        ]),
      ],
    });
    const events: { readonly type: string; readonly name: string }[] = [];
    using warm = new AutoMovieCompiler({
      brands: types,
      observe(event) {
        events.push({ type: event.type, name: event.name });
      },
    });
    assert.ok(warm.replace([rigV1]).success);
    // Warm via first inline staging overlay.
    const first = warm.staging.motion({ staging: makeInlineStaging("inline-1", 15) });
    assert.ok(first.success);
    assert.ok(events.some((e) => e.type === "execute" && e.name === "rigReading.rig"));

    // Unseen inline staging overlay referencing unchanged declaration-backed rig must NOT re-execute rigReading.*
    events.length = 0;
    const secondStage: IAutoMovieStaging = makeInlineStaging("unseen-inline-2", 25);
    const second = warm.staging.motion({ staging: secondStage });
    assert.ok(second.success);
    const executed = events.filter((e) => e.type === "execute").map((e) => e.name);
    const reused = events.filter((e) => e.type === "reuse").map((e) => e.name);
    assert.equal(executed.includes("rigReading.rig"), false, JSON.stringify({ executed, reused }));
    assert.equal(executed.includes("rigReading.withDrawn"), false, JSON.stringify({ executed, reused }));
    assert.equal(executed.includes("rigReading.drawn"), false, JSON.stringify({ executed, reused }));
    assert.ok(reused.includes("rigReading.rig") || reused.includes("rigReading.withDrawn"));

    using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
    assert.ok(fresh.replace([structuredClone(rigV1)]).success);
    assert.deepEqual(second, fresh.staging.motion({ staging: structuredClone(secondStage) }));

    // Editing the underlying rig declaration must invalidate and re-execute rigReading.rig.
    assert.ok(warm.update(rigV2).success);
    events.length = 0;
    const thirdStage: IAutoMovieStaging = makeInlineStaging("unseen-inline-3", 25);
    const third = warm.staging.motion({ staging: thirdStage });
    assert.ok(third.success);
    assert.ok(events.some((e) => e.type === "execute" && e.name === "rigReading.rig"));
    assert.equal(third.value.bodies[0]!.coordinates.length, 2);
  });

  test("in-session cold compile interns settled kept answers without partDigests while matching canonical digests, trace digests, and A->B->A undo reuse", (): void => {
    const stageA: IAutoMovieStaging = makePhasePoseStaging({ travel1: 1.0, angle1: 20 });
    const stageB: IAutoMovieStaging = makePhasePoseStaging({ travel1: 1.2, angle1: 25 });
    const shared = AutoMovieCompiler.createSharedStore();
    try {
      // Work-count comparison at the database layer: canonical shared store vs fast in-session store.
      const runDb = (withShared: boolean): {
        readonly partDigests: number;
        readonly preparedKept: number;
        readonly localRecords: number;
        readonly motionDigest: string;
      } => {
        const db = createDatabase({ brands: types, ...(withShared && { shared }) });
        try {
          const records = AutoMovieCompilerRecording.create({ registry: db });
          const passes = registerPasses(records);
          const staged = registerStaging(
            { records, rig: () => assert.fail("Inline rigs only.") },
            passes,
            undefined,
            undefined,
            undefined,
            undefined,
            (item) => { (db.store.trustedPlain ??= new WeakSet()).add(item); },
            (item) => { db.store.immutable.add(item); },
          );
          assert.ok(db.submit("", [structuredClone(stageA)]).success);
          const compiled = read(db, (context) =>
            staged.compile(context, { id: stageA.id, scope: [], continues: null }),
          );
          assert.ok(compiled.success && compiled.value !== null);
          let preparedKept: number = 0;
          for (const kept of db.store.kept.values()) {
            if (kept.prepared !== undefined) ++preparedKept;
          }
          let localRecords: number = 0;
          for (const rec of db.store.records.values()) {
            if (rec.version.startsWith("s:")) ++localRecords;
          }
          return {
            partDigests: db.store.partDigests.size,
            preparedKept,
            localRecords,
            motionDigest: compiled.value.motion.digest,
          };
        } finally {
          db.close();
        }
      };

      const control = runDb(true);
      const fastDb = runDb(false);
      assert.equal(fastDb.motionDigest, control.motionDigest);
      assert.ok(control.preparedKept > 0, `expected control preparedKept > 0, got ${control.preparedKept}`);
      assert.equal(fastDb.preparedKept, 0, "in-session settled passes must not canonically encode kept answers");
      assert.equal(fastDb.partDigests, 0, "in-session settled passes must not index partDigests");
      assert.ok(fastDb.localRecords > 0);

      // End-to-end AutoMovieCompiler parity: motion digest, canonical trace digest, and A -> B -> A undo reuse.
      using canonical = new AutoMovieCompiler({ brands: types, shared });
      const canonicalTraced = canonical.trace(() => canonical.staging.compile({ staging: structuredClone(stageA) }));
      assert.ok(canonicalTraced.value.success && canonicalTraced.dependency.complete);

      const events: string[] = [];
      using fast = new AutoMovieCompiler({
        brands: types,
        observe({ type, name }) {
          if (type === "execute") events.push(name);
        },
      });
      const fastCompile = fast.staging.compile({ staging: structuredClone(stageA) });
      assert.ok(fastCompile.success);
      assert.equal(fastCompile.value.motion.digest, canonicalTraced.value.value.motion.digest);
      assert.deepEqual(fastCompile.value, canonicalTraced.value.value);

      const fastTraced = fast.trace(() => fast.staging.compile({ staging: structuredClone(stageA) }));
      assert.ok(fastTraced.dependency.complete);
      assert.equal(fastTraced.dependency.digest, canonicalTraced.dependency.digest);

      // Exact A -> B -> A undo reuse with fresh structuredClone(stageA).
      const edited = fast.staging.compile({ staging: structuredClone(stageB) });
      assert.ok(edited.success);
      assert.notEqual(edited.value.motion.digest, fastCompile.value.motion.digest);
      events.length = 0;
      const undone = fast.staging.compile({ staging: structuredClone(stageA) });
      assert.ok(undone.success);
      assert.equal(undone.value.motion.digest, fastCompile.value.motion.digest);
      assert.equal(events.includes("stagingCompilation.playedContent"), false, JSON.stringify(events));
      assert.equal(events.includes("stagingCompilation.reading"), false, JSON.stringify(events));
      assert.equal(events.includes("stagingCompilation.base"), false, JSON.stringify(events));
      assert.equal(events.includes("stagingCompilation.motion"), false, JSON.stringify(events));
    } finally {
      shared.close();
    }
  });
});
