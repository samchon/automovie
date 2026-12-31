import type { IAutoMovieStagedSample, IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../../records/createDatabase";
import { read } from "../read";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { atMoment } from "./atMoment";
import { createReachRig } from "./createReachRig";
import { createRowRig } from "./createRowRig";
import { createTrialReader } from "./createTrialReader";
import { goalOnPlace } from "./goalOnPlace";
import { momentAt } from "./momentAt";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { within } from "./within";

test.each([0, 1, 2, 8, 16])("trial declarations read %i hinge names once in link order", (count) => {
  const names = Array.from({ length: count }, (_, i) => "joint/" + i);
  const reads: number[] = [];
  const hinges = names.map((id) => id);
  for (const [i, id] of names.entries())
    Object.defineProperty(hinges, i, { get() { reads.push(i); return id; } });
  const rig = createRowRig("arm", hinges, { speed: 4 });
  const links = ["root", ...names.map((id) => id + "Link")];
  assert.deepEqual(rig.links.map(({ id }) => id), links);
  assert.deepEqual(rig.joints!.map(({ id, parent, child }) => [id, parent, child]),
    names.map((id, i) => [id, links[i], links[i + 1]]));
  assert.deepEqual(reads, names.map((_, i) => i));
});

test.each([8, 16])("trial declarations own both joint rotations for %i independent arms", (count) => {
  const arms = Array.from({ length: count }, (_, i) => createReachRig(String(i), ["x", "y"], 0.3, 30));
  const rotations = arms.flatMap((arm) => arm.joints!.map(({ frame }) => frame.rotation));
  for (const rotation of rotations) assert.deepEqual(rotation, { x: 0, y: 0, z: 0, w: 1 });
  assert.equal(new Set(rotations).size, 2 * count);
  for (const arm of arms) {
    assert.deepEqual(arm.joints!.map(({ frame }) => frame.position), [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0.3 }]);
    assert.deepEqual(arm.links.map(({ id }) => id), ["root", "h0Link", "h1Link"]);
  }
});

test.each([8, 16])("trial declarations own the starting poses of %i independent arms", (count) => {
  const starts = Array.from({ length: count }, () => stage(0.3).bodies[0]!.start!);
  const places = starts.map((start) => start.place);
  for (const place of places)
    assert.deepEqual(place, { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  assert.equal(new Set(places).size, count);
  const original = stage(0.3);
  const changed = stage(0.1);
  assert.notDeepEqual(original.statements, changed.statements);
  assert.deepEqual(original.bodies, changed.bodies);
});

/**
 * Two independent arms that reach for a place at the same moment, each by a pose that is solved. Only the
 * place of the first changes between variants.
 */
function stage(x: number): IAutoMovieStaging {
  const reach = (id: string, across: number) => goalOnPlace(`${id} reaches`, atMoment("turn"), onBody(id, "tip"), { x: across, y: 0, z: 0.4 });
  return {
    ...TRIAL_SETTING, id: "paired", end: atMoment("end"),
    bodies: ["pointer", "arm"].map((id) => placeBody(id, createReachRig(id, ["y", "y"], 0.3, 30), {}, true)),
    statements: [momentAt("begin", 0), momentAt("turn", 1), momentAt("end", 2), reach("pointer", x), reach("arm", 0.2)],
  };
}

/** Observe the same compiler boundary the trial opens before preparing its player. */
function compile(inputs: readonly IAutoMovieStaging[]) {
  const executed: string[] = [];
  const db = createDatabase({
    observe(event) {
      if (event.type === "execute") executed.push(event.name);
    },
  });
  try {
    const run = AutoMovieCompilerStagingCompilation.install({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => assert.fail("The trial declares its rigs in place."),
    });
    return inputs.map((staging) => {
      executed.length = 0;
      const result = read(db, (context) => run(context, { staging }));
      const count = (pass: string) => executed.filter((name) => name === `stagingCompilation.${pass}`).length;
      return {
        result,
        work: {
          played: count("played"), report: count("report"), poses: count("pose"), rigs: count("canonicalRig"),
        },
      };
    });
  } finally {
    db.close();
  }
}

test("independent trial sessions solve afresh while repeated declarations in one session retain their poses", (): void => {
  const inputs = [stage(0.3), stage(0.3), stage(0.1), stage(0.1)];
  const independent = inputs.flatMap((input) => compile([structuredClone(input)]));
  const shared = compile(structuredClone(inputs));
  assert.deepEqual(shared.map(({ result }) => result), independent.map(({ result }) => result));
  assert.notDeepEqual(shared[0]!.result.value?.motion, shared[2]!.result.value?.motion);
  const cold = { played: 1, report: 1, poses: 2, rigs: 2 };
  const repeated = { played: 0, report: 0, poses: 0, rigs: 0 };
  assert.deepEqual(independent.map(({ work }) => work), inputs.map(() => cold));
  assert.deepEqual(shared.map(({ work }) => work), [cold, repeated, { ...cold, poses: 1, rigs: 0 }, repeated]);
});

test("trial report and reverse seeks retain independent playback after the database closes", (): void => {
  const inputs = [stage(0.1), stage(0.3)];
  const shared = compile(structuredClone(inputs));
  for (const [index, input] of inputs.entries()) {
    const calls: [number, string][] = [];
    const reader = createTrialReader(input, (second, side) => calls.push([second, side]));
    const { result } = shared[index]!;
    assert.ok(result.value);
    assert.deepEqual(reader.compiled, result.value);
    assert.deepEqual(reader.findings, result.success ? [] : result.errors.map((finding) => JSON.stringify(finding)));
    assert.deepEqual(reader.warnings, (result.warnings ?? []).map((finding) => JSON.stringify(finding)));
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: result.value.motion });
    assert.ok(prepared.success);
    const seconds = [0, ...within(0, reader.end, 100), reader.end];
    for (const second of [...seconds].reverse())
      for (const side of ["left", "right"] as const) {
        const sample: IAutoMovieStagedSample = prepared.value.read({ second, side, rates: true });
        for (const [body, { id, rig }] of result.value.motion.bodies.entries()) {
          const placed: IAutoMovieStagedSample["bodies"][number] | undefined = sample.bodies[body];
          assert.ok(placed?.type === "present" && placed.rates);
          for (const [j, { of, axis }] of rig.coordinates.entries()) {
            assert.equal(reader.rate(id, `${of}.${axis}`, second, side), placed.rates[j]);
            if (side === "right") assert.equal(reader.value(id, `${of}.${axis}`, second), placed.values[j]);
          }
        }
      }
    assert.deepEqual(calls, [...seconds].reverse().flatMap((second) => [[second, "left"], [second, "right"]]));
  }
});
