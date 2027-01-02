import type { IAutoMovieModelDeclaration, IAutoMovieStaging } from "@automovie/interface";
import {
  AutoMovieKinematicsBaseChecking,
  AutoMovieKinematicsBaseLaying,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsMotionWriting,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsStagingPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnHeight } from "../test/trial/goalOnHeight";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

test("two inline edits separated by undo both receive the original clearance searches", () => {
  const cube = (id: string, x: number) => placeBody(id, createBlockRig({
    id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [],
  }), { place: { ...TRIAL_ORIGIN, position: { x, y: 0.1, z: 0 } } }, true);
  // The first two boxes stay within the margin. Only the last box's destination changes.
  const stage = (x: number, z: number): IAutoMovieStaging => ({
    ...TRIAL_SETTING, id: "slide", end: atMoment("end"), clearance: { margin: 0.1 },
    bodies: [cube("a", 0), cube("b", 0.25), cube("slider", 0.52)],
    statements: [
      momentAt("begin", 0), momentAt("mid", 1), momentAt("end", 2),
      {
        type: "meeting", id: "late-clear", during: spanOf(atMoment("mid"), atMoment("end")),
        a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "clear", margin: 0.08 },
      },
      {
        type: "path", id: "slide-box", during: spanOf(atMoment("mid"), atMoment("end")), pace: { type: "eased" },
        course: {
          type: "points", frame: onBody("slider"), in: TRIAL_WORLD, attitude: { type: "free" },
          points: [{ place: { x: 0.52, y: 0.1, z: 0 } }, { place: { x, y: 0.1, z } }],
        },
      },
    ],
  });
  using play = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play");
  const services: string[] = [];
  using session = new AutoMovieCompiler({
    brands: types,
    observe({ name, type }) {
      if (type === "service") services.push(name);
    },
  });
  const original = stage(0.51, 0);
  const initial = session.staging.compile({ staging: original });
  assert.ok(initial.value);
  const first = play.mock.results.at(-1);
  assert.ok(first?.type === "return" && first.value.value?.legs?.length);
  const legs = first.value.value.legs;
  assert.ok(legs.some((leg) => leg.looks.some((look) => look.clearances?.size)));
  for (const staging of [stage(0.49, 0), stage(0.51, 0.02)]) {
    play.mockClear();
    const edited = session.staging.compile({ staging });
    assert.ok(edited.value);
    assert.notEqual(edited.value.motion.digest, initial.value.motion.digest);
    assert.equal(play.mock.calls.length, 1);
    const before = play.mock.calls[0]![0].before?.legs;
    assert.equal(before?.length, legs.length);
    for (const [i, leg] of legs.entries()) assert.equal(before?.[i]?.looks, leg.looks);

    using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
    assert.deepEqual(edited, fresh.staging.compile({ staging: structuredClone(staging) }));
    play.mockClear();
    services.length = 0;
    assert.deepEqual(session.staging.compile({ staging: structuredClone(original) }), initial);
    assert.equal(play.mock.calls.length, 0);
    assert.ok(!services.includes("stagingCompilation.clearances"));
  }
});

test.each(["append", "drop"])("a session lends the previous leg across a late goal %s and restores the exact undo", (edit) => {
  const early = goalOnPlace("first", atMoment("half"), onBody("box"), { x: 1.3, y: 0, z: 0 });
  const late = goalOnPlace("last", atMoment("end"), onBody("box"), { x: 1.5, y: 0, z: 0 });
  const short = createDrive([early]);
  const long = createDrive([early, late]);
  const [initial, next] = edit === "append" ? [short, long] as const : [long, short] as const;
  const request = { staging: initial.id };
  const play = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play");
  using session = new AutoMovieCompiler({ brands: types });
  function fresh(staging: IAutoMovieStaging) {
    using reference = new AutoMovieCompiler({ brands: types, capacity: 0 });
    assert.ok(reference.replace([structuredClone(staging)]).success);
    return reference.staging.motion(request);
  }
  try {
    assert.ok(session.replace([initial]).success);
    const original = session.staging.motion(request);
    assert.ok(original.value);
    const first = play.mock.results.at(-1);
    assert.ok(first?.type === "return" && first.value.value?.legs?.length);
    const prior = first.value.value.legs[0]!;
    assert.ok(prior.looks.length);
    const pin = session.pin();
    try {
      play.mockClear();
      assert.ok(session.update(next).success);
      const changed = session.staging.motion(request);
      assert.equal(play.mock.calls.length, 1);
      const lent = play.mock.calls[0]![0].before?.legs?.[0];
      assert.ok(lent);
      assert.equal(lent.looks, prior.looks);
      assert.notEqual(lent.timed.passes, prior.timed.passes);
      assert.deepEqual(changed, fresh(next));
      assert.notDeepEqual(changed, original);
      assert.deepEqual(pin.staging.motion(request), original);
      play.mockClear();
      assert.ok(session.update(structuredClone(initial)).success);
      assert.deepEqual(session.staging.motion(request), original);
      assert.equal(play.mock.calls.length, 0);
    } finally {
      pin.release();
    }

    const beside = goalOnPlace("beside", atMoment("half"), onBody("crate"), { x: 0.02, y: 0.2, z: 2 });
    const go = { id: "go", statements: [late] };
    const stay = { id: "stay", statements: [beside] };
    const select = (reverse: boolean) => createDrive([early, {
      type: "choice", id: "branch", at: atMoment("begin"),
      groups: reverse ? [stay, go] : [go, stay],
    }]);
    const selected = select(false);
    const switched = select(true);
    let chosen: ReturnType<typeof fresh> | undefined;
    for (const staging of [
      createDrive([early, beside]),
      createDrive([beside, early]),
      createDrive([momentAt("extra", 0.1), beside, early]),
      selected,
      switched,
      initial,
    ]) {
      assert.ok(session.update(staging).success);
      const result = session.staging.motion(request);
      assert.ok(result.value);
      assert.deepEqual(result, fresh(staging));
      if (staging === selected) chosen = result;
      if (staging === switched) {
        assert.ok(chosen?.value);
        assert.notEqual(result.value.digest, chosen.value.digest);
      }
      assert.deepEqual(session.staging.motion(request), result);
    }
  } finally {
    play.mockRestore();
  }
});

test.each([2, 4])("undo retains the preview and findings of %i invalid goals without another inspection", (count) => {
  const rig = createRowRig("shaft", ["axle"]);
  const stage = (end: number): IAutoMovieStaging => ({
    ...TRIAL_SETTING, id: "shafts", end: atMoment("end"),
    bodies: [placeBody("bar", rig, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", end),
      ...Array.from({ length: count }, (_, i) =>
        goalOnHeight("lift-" + i, atMoment("end"), onBody("bar", "absent-" + i), i)),
    ],
  });
  const seen = new Set<object>();
  const repeated: object[] = [];
  const executed: string[] = [];
  using session = new AutoMovieCompiler({
    brands: {
      ...types,
      isMap(item) {
        if (Object.hasOwn(item, "severity")) {
          if (seen.has(item)) repeated.push(item);
          seen.add(item);
        }
        return types.isMap(item);
      },
    },
    observe({ name, type }) {
      if (type === "execute") executed.push(name);
    },
  });
  const staging = stage(1);
  const initial = session.staging.compile({ staging });
  assert.ok(!initial.success && initial.value);
  assert.ok(initial.errors.length >= count);
  assert.ok(seen.size >= count);
  for (const end of [2, 3, 4]) {
    const edited = session.staging.compile({ staging: stage(end) });
    assert.ok(!edited.success && edited.value);
    assert.equal(edited.value.motion.interval.end, end);
    repeated.length = 0;
    executed.length = 0;
    const undo = session.staging.compile({ staging });
    assert.deepEqual(undo, initial);
    assert.ok(!executed.includes("stagingCompilation.playedContent"));
    assert.equal(repeated.length, 0, JSON.stringify({ end, executed, count: repeated.length, first: repeated[0] }));
  }
});

test("a sibling's length retimes a seeded hinge while an unrelated key leaves it alone", () => {
  using lay = vi.spyOn(AutoMovieKinematicsBaseLaying, "revise");
  using check = vi.spyOn(AutoMovieKinematicsBaseChecking, "check");
  using write = vi.spyOn(AutoMovieKinematicsMotionWriting, "write");
  const rig = createRowRig("shaft", ["axle"]);
  const demand = { outputs: [{ body: "rotor", channels: ["axle"], links: [] }] };
  const delay = {
    type: "length", from: onBody("rule"), to: onBody("rule", "tip"), share: 1,
  } as const;
  const angles: number[] = [];
  for (const seed of [7, 19]) {
    using session = new AutoMovieCompiler({ brands: types });
    const draw = { type: "drawn", law: "even", mean: 18, deviation: 3, per: "body", key: "arc", seed } as const;
    const turn = (body: string, value: number | typeof draw) =>
      baseOf("turn-" + body, body, spanOf(atMoment("begin"), atMoment("end")),
        ["begin", "crest", "end"].map((id) => ({
          at: atMoment(id),
          values: [{ of: "axle", axis: "turn", value: id === "crest" ? value : 0, rate: 0 }],
        })));
    const stage = (length: number, other: number): IAutoMovieStaging => ({
      ...TRIAL_SETTING, id: "timed-shafts", end: atMoment("end"),
      bodies: [
        placeBody("rotor", rig, {}, true),
        placeBody("other", createRowRig("idle-shaft", ["axle"]), {}, true),
        placeBody("rule", createBlockRig({
          id: "ruler", half: { x: length, y: 0.1, z: 0.1 }, mass: 2,
          sites: [{ id: "tip", frame: { ...TRIAL_ORIGIN, position: { x: length, y: 0, z: 0 } } }],
        }), {}, true),
      ],
      statements: [
        momentAt("begin", 0),
        { type: "instant", id: "crest", bounds: [{ after: atMoment("begin"), least: delay, most: delay }] },
        momentAt("end", 3), turn("rotor", draw), turn("other", other),
      ],
    });
    let peak: number | undefined;
    for (const [phase, length, other] of [
      ["initial", 1, 10], ["unrelated", 1, 20], ["clock", 2, 20], ["undo", 1, 20],
    ] as const) {
      const staging = stage(length, other);
      lay.mockClear();
      check.mockClear();
      write.mockClear();
      const result = session.staging.motion({ staging, demand });
      assert.ok(result.success);
      const work = [lay.mock.calls.length, check.mock.calls.length, write.mock.calls.length];
      assert.deepEqual(work, phase === "initial" || phase === "clock" ? [1, 1, 1] : [0, 0, 0], phase);
      using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
      assert.deepEqual(result, fresh.staging.motion({ staging: structuredClone(staging), demand }));
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: result.value });
      assert.ok(reader.success);
      const at = (second: number) => {
        const body = reader.value.read({ second, rates: true }).bodies[0]!;
        assert.ok(body.type === "present");
        return body;
      };
      // A keyed cubic with zero end rates reaches half its angle at half
      // the duration. Its peak speed there is inversely proportional to time.
      peak ??= at(length).values[0]!;
      assert.ok(peak >= 15 && peak <= 21);
      assert.ok(Math.abs(at(length).values[0]! - peak) < 1e-9);
      const middle = at(length / 2);
      assert.ok(Math.abs(middle.values[0]! - peak / 2) < 1e-9);
      assert.ok(Math.abs(middle.rates![0]! - 1.5 * peak / length) < 1e-9);
    }
    assert.ok(peak !== undefined);
    angles.push(peak);
  }
  assert.notEqual(angles[0], angles[1]);
});

test("a named sibling tracks grouped clock sites independently of inline and committed drawing edits", () => {
  const form = { type: "bevel", width: 0.2, height: 0.2, depth: 0.2, inset: 0.02 } as const;
  const shift = { x: 0.25 };
  const ruler = (reverse: boolean, part = "bar"): IAutoMovieModelDeclaration => ({
    type: "model", id: "ruler", name: "Ruler", draw: { family: "ruler", units: {} },
    physics: { material: "wood" },
    parts: [{ id: "bar", mass: 2, color: "#808080", roughness: 0.5,
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 } }],
    drawings: [{ part: "bar", form: { type: "group", bodies: [{ form }] } }],
    groups: [{
      index: "row", first: 1, count: { name: "ends", value: 2, least: 2, reason: "Two ends." },
      each: { groups: [{
        index: "mark", count: { name: "marks", value: 1, least: 1, reason: "One tip." },
        enabled: { operator: ">", left: { dimension: reverse ? "{row.reverse}" : "{row}" }, right: 1 },
        each: {
          sites: [{ id: "tip", at: { part: null, offset: { x: { dimension: "{row}" } } },
            surface: { type: "point" } }],
          drawingBodies: { [part]: [{ form, offset: shift }] },
        },
      }] },
    }],
  });
  const delay = { type: "length", from: onBody("rule"), to: onBody("rule", "tip"), share: 1 } as const;
  const stage: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "read-rule", end: atMoment("end"),
    bodies: [
      placeBody("rotor", createRowRig("shaft", ["axle"]), {}, true),
      { id: "rule", rig: { type: "reference", target: "model", id: "ruler" }, fixed: true,
        start: { in: TRIAL_WORLD, place: TRIAL_ORIGIN } },
    ],
    statements: [
      momentAt("begin", 0),
      { type: "instant", id: "crest", bounds: [{ after: atMoment("begin"), least: delay, most: delay }] },
      momentAt("end", 3),
      baseOf("rotate", "rotor", spanOf(atMoment("begin"), atMoment("end")),
        ["begin", "crest", "end"].map((id) => ({
          at: atMoment(id),
          values: [{ of: "axle", axis: "turn", value: id === "crest" ? 20 : 0, rate: 0 }],
        }))),
    ],
  };
  const request = { staging: stage.id, demand: { outputs: [{ body: "rotor", channels: ["axle"], links: [] }] } };
  const events: string[] = [];
  using session = new AutoMovieCompiler({
    brands: types, capacity: Infinity,
    observe({ type, name }) { if (type === "execute") events.push(name); },
  });
  const original = ruler(true);
  assert.ok(session.replace([original, stage]).success);
  const scene = () => session.model.product(original.id, { type: "scene" });
  const initial = scene();
  const motion = session.staging.motion(request);
  assert.ok(initial.success && motion.success);
  const pin = session.pin();
  try {
    // The same caller-owned record is first a local shadow, then an edit.
    shift.x = 0.75;
    const overlay = session.model.product(original, { type: "scene" });
    assert.ok(overlay.success);
    assert.notDeepEqual(overlay.value, initial.value);
    const absent = session.model.product(ruler(true, "lost"), { type: "scene" });
    assert.ok(!absent.success);
    assert.ok(absent.errors.some(({ kind, segments }) =>
      kind === "reference" && segments.includes("drawingBodies") && segments.at(-1) === "lost"));
    assert.deepEqual(session.model.product(original, { type: "scene" }), overlay);
    assert.deepEqual(scene(), initial);
    assert.deepEqual(session.staging.motion(request), motion);
    for (const [phase, reverse, offset] of [
      ["draw", true, 0.75], ["site", false, 0.75], ["undo", true, 0.25],
    ] as const) {
      shift.x = offset;
      const next = ruler(reverse);
      assert.ok(session.update(next).success);
      events.length = 0;
      const current = session.staging.motion(request);
      assert.ok(current.success);
      if (phase === "draw") {
        assert.deepEqual(current, motion);
        assert.ok(!events.includes("rigReading.rig"));
        assert.ok(!events.includes("stagingCompilation.playedContent"));
        assert.deepEqual(scene(), overlay);
      } else if (phase === "site") {
        assert.ok(events.includes("rigReading.rig"));
        assert.ok(events.includes("stagingCompilation.playedContent"));
        assert.notDeepEqual(current, motion);
      } else {
        assert.deepEqual(current, motion);
        assert.deepEqual(scene(), initial);
      }
      using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
      assert.ok(fresh.replace(structuredClone([next, stage])).success);
      assert.deepEqual(current, fresh.staging.motion(request));
      assert.deepEqual(scene(), fresh.model.product(next.id, { type: "scene" }));
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: current.value });
      assert.ok(reader.success);
      const body = reader.value.read({ second: 1 }).bodies[0]!;
      assert.ok(body.type === "present");
      assert.ok(Math.abs(body.values[0]! - (reverse ? 20 : 10)) < 1e-9);
    }
    assert.deepEqual(pin.model.product(original.id, { type: "scene" }), initial);
    assert.deepEqual(pin.staging.motion(request), motion);
  } finally {
    pin.release();
  }
});

test("a partial play still lends its surviving bodies when a missing rig returns", () => {
  const drive = createDrive([]);
  const rig = createRowRig("shaft", ["axle"]);
  const staging: IAutoMovieStaging = {
    ...drive,
    bodies: [...drive.bodies, {
      ...placeBody("bar", rig, {}, true),
      rig: { type: "reference", target: "rig", id: rig.id },
    }],
  };
  const request = { staging: staging.id };
  using session = new AutoMovieCompiler({ brands: types });
  using play = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play");
  assert.ok(session.replace([rig, staging]).success);
  const original = session.staging.motion(request);
  assert.ok(original.success);
  assert.ok(session.replace([staging]).success);
  const partial = session.staging.motion(request);
  assert.ok(!partial.success && partial.value);
  const survivors = drive.bodies.map(({ id }) => id);
  assert.deepEqual(partial.value.bodies.map(({ id }) => id), survivors);
  assert.deepEqual(partial.errors.filter(({ kind }) => kind === "reference").map(({ producer, segments }) =>
    [producer, segments]), [
    ["AutoMovieCompilerRigReading.install", ["bodies", drive.bodies.length, "rig"]],
    ["AutoMovieKinematicsStagingReading.read", ["bodies", drive.bodies.length, "rig"]],
  ]);
  play.mockClear();
  assert.deepEqual(session.staging.motion(request), partial);
  assert.equal(play.mock.calls.length, 0);
  assert.ok(session.replace(structuredClone([rig, staging])).success);
  assert.deepEqual(session.staging.motion(request), original);
  assert.equal(play.mock.calls.length, 1);
  const prior = play.mock.calls[0]![0].before;
  assert.ok(prior?.legs?.length);
  assert.deepEqual(prior.motion.bodies.map(({ id }) => id), survivors);
});

test.each([4, 8])("a demand for one of %i independent hinges survives another hinge's edit", (count) => {
  using lay = vi.spyOn(AutoMovieKinematicsBaseLaying, "revise");
  using check = vi.spyOn(AutoMovieKinematicsBaseChecking, "check");
  using write = vi.spyOn(AutoMovieKinematicsMotionWriting, "write");
  using admit = vi.spyOn(AutoMovieKinematicsRigAdmission, "admit");
  using play = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play");
  const work = () => [lay.mock.calls.length, check.mock.calls.length, write.mock.calls.length];
  const unexpected: object[] = [];
  const rig = createRowRig("shaft", ["axle"]);
  const times = [momentAt("begin", 0), momentAt("crest", 1), momentAt("end", 2)];
  for (const selected of ["barrier", "west-73"]) {
    const names = [selected, ...Array.from({ length: count - 1 }, (_, i) => "part-" + i)];
    for (const reverseBodies of [false, true]) for (const reverseStatements of [false, true]) {
      const bodies = names.map((name) => ({
        ...placeBody(name, rig, {}, true),
        rig: { type: "reference", target: "rig", id: rig.id } as const,
      }));
      if (reverseBodies) bodies.reverse();
      const index = reverseBodies ? count - 1 : 0;
      const stage = (angle: number, other: number, end = 2): IAutoMovieStaging => {
        const bases = names.map((name, i) =>
          baseOf("turn-" + name, name, spanOf(atMoment("begin"), atMoment("end")),
            times.map(({ id }, j) => ({
              at: atMoment(id),
              values: [{ of: "axle", axis: "turn", value: j === 1 ? (i === 0 ? angle : i === 1 ? other : i) : 0, rate: 0 }],
            })),
          ));
        return {
          ...TRIAL_SETTING, id: "shafts", bodies, end: atMoment("end"),
          statements: [times[0]!, times[1]!, momentAt("end", end), ...(reverseStatements ? bases.reverse() : bases)],
        };
      };
      const events: string[] = [];
      using session = new AutoMovieCompiler({
        brands: types,
        observe({ name, type }) {
          if (type === "execute" || type === "service") events.push(name);
        },
      });
      const demand = { outputs: [{ body: selected, channels: ["axle"], links: [] }] };
      const request = { staging: "shafts", demand };
      let original: string | null = null;
      for (const [phase, angle, other] of [
        ["cold", 24, 12], ["other", 24, 12.00001], ["own", 24.00001, 12.00001], ["undo", 24, 12],
      ] as const) {
        events.length = 0;
        const before = work();
        const rigs = admit.mock.calls.length;
        const declaration = stage(angle, other);
        const admitted = session.replace([rig, declaration]);
        assert.ok(admitted.success, JSON.stringify(admitted.success || admitted.errors));
        assert.equal(events.length, 0);
        assert.deepEqual(work(), before);
        const traced = session.trace(() => session.staging.motion(request));
        const result = traced.value;
        assert.ok(traced.dependency.complete && traced.dependency.digest);
        if (phase === "cold") original = traced.dependency.digest;
        else if (phase === "undo") assert.equal(traced.dependency.digest, original);
        else assert.notEqual(traced.dependency.digest, original);
        if (phase === "other" || phase === "own")
          assert.ok(play.mock.calls.at(-1)?.[0].before?.legs?.length, phase);
        assert.ok(result.success);
        const used = work().map((value, i) => value - before[i]!);
        assert.ok(admit.mock.calls.length - rigs <= (phase === "cold" ? 1 : 0));
        for (const name of ["pose", "approach", "flight", "loose", "mass", "report", "clearances"])
          assert.ok(!events.includes("stagingCompilation." + name), name);
        // One symmetric cubic starts and ends at rest. Only its midpoint has peak speed.
        const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: result.value });
        assert.ok(player.success);
        for (const [second, position, rate] of [[1.5, angle / 2, -1.5 * angle], [1, angle, 0], [0.5, angle / 2, 1.5 * angle]] as const) {
          const body = player.value.read({ second, rates: true }).bodies[index]!;
          assert.ok(body.type === "present");
          assert.ok(Math.abs(body.values[0]! - position) < 1e-9);
          assert.ok(Math.abs(body.rates![0]! - rate) < 1e-9);
        }
        for (const [i, body] of result.value.bodies.entries())
          if (i !== index) assert.equal(body.coordinates[0], -1);
        events.length = 0;
        assert.deepEqual(session.trace(() => session.staging.motion(structuredClone(request))), traced);
        assert.equal(events.length, 0);
        assert.deepEqual(work().map((value, i) => value - before[i]!), used);

        using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
        assert.ok(fresh.replace(structuredClone([rig, declaration])).success);
        const start = work();
        const freshResult = fresh.trace(() => fresh.staging.motion(request));
        assert.deepEqual(traced.value, freshResult.value);
        assert.ok(freshResult.dependency.complete);
        if (phase !== "other") assert.deepEqual(traced.dependency, freshResult.dependency);
        const independent = work().map((value, i) => value - start[i]!);
        assert.deepEqual(independent, [1, 1, 1]);
        if (phase === "other") {
          // A fresh solve observes base and motion queries omitted by a reused leg.
          // Compare digests for the same reads under an independent memory budget.
          using matched = new AutoMovieCompiler({ brands: types, capacity: 10_000_000 });
          assert.ok(matched.replace(structuredClone([rig, stage(24, 12)])).success);
          assert.equal(matched.trace(() => matched.staging.motion(request)).dependency.digest, original);
          assert.ok(matched.replace(structuredClone([rig, declaration])).success);
          assert.deepEqual(matched.trace(() => matched.staging.motion(request)), traced);
        }
        // Admission can validate the changed sibling. It cannot change the requested curve.
        const bound = phase === "other" ? 0 : 1;
        if (used.some((n) => n > bound))
          unexpected.push({ selected, reverseBodies, reverseStatements, phase, layCheckWrite: used });
        // The counts are sufficient. Do not keep the past sessions' inputs alive in the spies.
        lay.mockClear();
        check.mockClear();
        write.mockClear();
        admit.mockClear();
        play.mockClear();
      }
      const changed = stage(24, 12, 3);
      for (const phase of ["retime", "remove", "restore"] as const) {
        const missing = phase === "remove";
        const rows = missing ? [changed] : [rig, changed];
        using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
        assert.ok(fresh.replace(structuredClone(rows)).success);
        assert.ok(session.replace(rows).success);
        events.length = 0;
        const actual = session.trace(() => session.staging.motion(request));
        const calls = play.mock.calls.map(([props]) => props.before ? props.before.legs?.length ?? 0 : null);
        const expected = fresh.trace(() => fresh.staging.motion(request));
        const probe = { phase, selected, reverseBodies, reverseStatements, events, calls };
        assert.equal(actual.value.success, !missing, JSON.stringify(probe));
        assert.ok(actual.dependency.complete && actual.dependency.digest, JSON.stringify(probe));
        assert.equal(actual.dependency.digest, expected.dependency.digest, JSON.stringify(probe));
        assert.deepEqual({ probe, ...actual }, { probe, ...expected });
        if (missing) assert.equal(actual.value.value, null);
        if (phase === "restore") assert.deepEqual(calls, [null], JSON.stringify(probe));
        if (actual.value.success) assert.equal(actual.value.value.interval.end, 3);
        play.mockClear();
        events.length = 0;
        assert.deepEqual(session.trace(() => session.staging.motion(structuredClone(request))), actual);
        assert.deepEqual(events, []);
        assert.equal(play.mock.calls.length, 0);
        lay.mockClear();
        check.mockClear();
        write.mockClear();
        admit.mockClear();
      }
    }
  }
  assert.deepEqual(unexpected, []);
});
