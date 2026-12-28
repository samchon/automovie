import type {
  IAutoMovieRig,
  IAutoMovieStagedSampleBody,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeStand } from "../test/trial/placeStand";
import { compileStagingMotion } from "./compileStagingMotion";
import { reportPlayed } from "./reportPlayed";

const BLOCK: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });

/** A stand of 1 m, a block 0.1 m above its upper face, and a block of which nothing says where it is. */
const STAGING: IAutoMovieStaging = {
  ...TRIAL_SETTING, id: "stands", end: atMoment("end"),
  bodies: [
    placeStand("stand", { x: 3, y: 1, z: 0 }, { x: 0.5, z: 0.5 }),
    placeBody("above", BLOCK, { in: onBody("stand", "top"), place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
    { id: "nowhere", rig: BLOCK },
  ],
  statements: [momentAt("begin", 0), momentAt("end", 2)],
};

/** What a service answers that cannot do its work. */
const refuse = (reason: string) => () => ({
  success: false as const,
  value: null,
  errors: [AutoMovieKinematicsFindingPlacing.write({ kind: "unsupported", segments: [], value: null, expected: "", reason, fix: "" })],
});

describe("A staging of which no movement comes out", (): void => {
  test("only carried bodies point back to the actual earlier index, outside the motion digest", (): void => {
    const first = compile({ orderStretches: refuse("no order") }).compilation.motion;
    const earlier = AutoMovieKinematicsMotionPlaying.state({ motion: first, second: 2, side: "left" }).value;
    assert.equal(first.carried, undefined);
    const { start: _start, ...above } = STAGING.bodies[1]!;
    const staging = { ...STAGING, bodies: [above, STAGING.bodies[0]!, { id: "new", rig: BLOCK }] };
    for (const standing of [false, true]) {
      const results = [earlier.bodies, [...earlier.bodies].reverse().slice(1)].map((bodies) => {
        const played = compileStagingMotion({
          passes: { ...bindPasses(), ...(standing && { orderStretches: refuse("no order") }) },
          staging, continues: { ...earlier, bodies },
          rig: () => { throw new Error("inline rigs only"); },
        });
        assert.ok(played.value);
        assert.equal(played.value.reportBasis.type, standing ? "standing" : "played");
        const { motion } = played.value;
        assert.deepEqual(motion.carried, [bodies.findIndex(({ id }) => id === "above"), -1, -1]);
        assert.equal(motion.history, undefined);
        return motion.digest;
      });
      assert.equal(results[0], results[1]);
    }
  });

  test("every body stands where it begins for the whole time, and the fault is told beside it", (): void => {
    const { compilation, reasons } = compile({ orderStretches: refuse("no order") });
    assert.deepEqual(compilation.motion.interval, { start: 0, end: 2 });
    for (const second of [0, 1, 2]) {
      near(placeOf(compilation, 1, second), [3, 1.1, 0]);
      near(placeOf(compilation, 2, second), [0, 0, 0]);
    }
    assert.ok(reasons.includes("no order"));
    assert.ok(reasons.some((reason) => reason.includes("Every body stands where it begins")));
    assert.equal(compilation.report.motion, compilation.motion.digest);
  });

  test("a service that fails there as well takes nothing but its own share away", (): void => {
    const { compilation, reasons } = compile({ placeFrames: refuse("no frames"), reportStaging: refuse("no report") });
    assert.deepEqual(compilation.motion.interval, { start: 0, end: 2 });
    // The frame of its start is not known, so its place counts in the world.
    near(placeOf(compilation, 1, 1), [0, 0.1, 0]);
    for (const reason of ["no frames", "no report"]) assert.ok(reasons.includes(reason), reason);
    assert.ok(compilation.report.statements.every(({ answers }) => answers.every(({ outcome }) => outcome.type === "untested")));
    assert.equal(compilation.report.statements.length, STAGING.statements.length);
  });

  test("compileStagingMotion handles null opening, failed leg with one standing write and no replay, secondary standing fault, report failure, and warning preservation (Item 14)", (): void => {
    const passes: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();

    // 1. Null opening (`readStaging` returns value: null): zero standing writes, returns null with finding.
    let writes: number = 0;
    const nullOpen = compileStagingMotion({
      passes: {
        ...passes,
        readStaging: refuse("null opening"),
        writeMotion: (unit, props) => {
          ++writes;
          return passes.writeMotion(unit, props);
        },
      },
      staging: STAGING,
      continues: null,
      rig: () => { throw new Error("inline rigs only"); },
    });
    assert.ok(!nullOpen.success);
    assert.equal(nullOpen.value, null);
    assert.equal(writes, 0);
    assert.ok(nullOpen.errors.some((e) => e.reason === "null opening"));

    // 2. Failed leg + secondary standing fault + warning preservation + exactly 1 standing write + 0 replays + report failure fallback.
    const writtenUnits: string[] = [];
    let orderCalls: number = 0;
    const brokenPasses: AutoMovieKinematicsStepPlaying.IPasses = {
      ...passes,
      orderStretches: () => {
        ++orderCalls;
        return {
          success: false as const,
          value: null,
          errors: [AutoMovieKinematicsFindingPlacing.write({ kind: "unsupported", segments: [], value: null, expected: "", reason: "failed leg order", fix: "" })],
          warnings: [AutoMovieKinematicsFindingPlacing.write({ kind: "range", severity: "warning", segments: [], value: null, expected: "", reason: "leg advisory warning", fix: "" })],
        };
      },
      cutPhases: (props) => {
        const real = passes.cutPhases(props);
        return {
          success: false,
          value: real.value,
          errors: [AutoMovieKinematicsFindingPlacing.write({ kind: "unsupported", segments: [], value: null, expected: "", reason: "secondary standing cut fault", fix: "" })],
        };
      },
      writeMotion: (unit, props) => {
        writtenUnits.push(unit);
        return passes.writeMotion(unit, props);
      },
      reportStaging: refuse("standing report failed"),
    };
    const played = compileStagingMotion({
      passes: brokenPasses,
      staging: STAGING,
      continues: null,
      rig: () => { throw new Error("inline rigs only"); },
    });
    assert.ok(!played.success && played.value !== null);
    const reported = reportPlayed(brokenPasses, played.value);

    // Exactly one standing write (`stands/standing`) and no leg replay (`orderCalls === 1`).
    assert.deepEqual(writtenUnits, ["stands/standing"]);
    assert.equal(orderCalls, 1);
    // Preserves best standing motion, original leg fault, secondary standing fault, and advisory warning.
    assert.equal(played.value.reportBasis.type, "standing");
    const errorReasons = played.errors.map((e) => e.reason);
    assert.ok(errorReasons.includes("failed leg order"));
    assert.ok(errorReasons.includes("secondary standing cut fault"));
    assert.ok((played.warnings ?? []).some((w) => w.reason === "leg advisory warning"));
    // Report failure preserves untested fallback report alongside the report error.
    assert.ok(reported.findings.some((f) => f.reason === "standing report failed"));
    assert.equal(reported.report.motion, played.value.motion.digest);
    assert.ok(
      reported.report.statements.every(({ answers }) =>
        answers.every(({ outcome }) => outcome.type === "untested"),
      ),
    );
  });
});

/** The compilation with some services in the place of the real ones. There is a motion in every case. */
function compile(broken: Partial<AutoMovieKinematicsStepPlaying.IPasses>): { readonly compilation: IAutoMovieStagingCompilation; readonly reasons: readonly string[] } {
  const passes: AutoMovieKinematicsStepPlaying.IPasses = { ...bindPasses(), ...broken };
  const played = compileStagingMotion({
    passes, staging: STAGING, continues: null,
    rig: () => { throw new Error("Every body states its rig in place."); },
  });
  assert.ok(!played.success && played.value !== null);
  const { report, findings } = reportPlayed(passes, played.value);
  return { compilation: { motion: played.value.motion, report }, reasons: [...played.errors, ...findings].map(({ reason }) => reason) };
}

/** Where the root of a body is at a second. */
function placeOf({ motion }: IAutoMovieStagingCompilation, body: number, second: number): readonly number[] {
  const state = AutoMovieKinematicsMotionPlaying.state({ motion, second, side: second === 2 ? "left" : "right" });
  assert.ok(state.value !== null);
  const sample: IAutoMovieStagedSampleBody = state.value.bodies[body]!.sample;
  assert.ok(sample.type === "present");
  return Array.from(sample.frames.slice(0, 3));
}

function near(found: readonly number[], expected: readonly number[]): void {
  found.forEach((one, axis) => assert.ok(Math.abs(one - expected[axis]!) < 1e-12, `${found.join(", ")} is not ${expected.join(", ")}`));
}
