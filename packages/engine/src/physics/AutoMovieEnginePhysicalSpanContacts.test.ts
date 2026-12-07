import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalRecoveryState,
} from "@automovie/interface";

import {
  type AutoMovieEnginePhysicalBalanceTypes,
  AutoMovieEnginePhysicalSpanContacts,
  AutoMovieEnginePhysicalSpanPose,
} from "../index";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

/** The body's mass, kilograms. */
const MASS: number = 75;

/** The cache's rate and the substeps per step. */
const RATE: number = 120;

const SUBSTEPS: number = 32;

describe("AutoMovieEnginePhysicalSpanContacts.prepareRecord", (): void => {
  /**
   * While a push response plays, the floor's reaction is recorded from its curves
   * (`AutoMovieEnginePhysicalSpanContacts`) as the linear inverted pendulum's:
   * the record the momentum audit reads holds the weight and only the planted
   * feet carry it.
   *
   * Scenarios, the two-foot biped of `test_physical_disturbance_span` pushed
   * forward at 1.2 m/s after a 0.1 s reaction, recorded substep by substep from
   * two steps before the trigger, both feet planted, sixteen steps on into the
   * swing:
   *
   * 1. Momentum: every step's floor normal impulses sum to m g / rate, the weight's
   *    impulse; with the centre of mass's height held, Newton's second law leaves
   *    no vertical momentum unaccounted.
   * 2. Provenance: every receipt joins the floor to a foot, and while one foot
   *    swings it receives no sample.
   * 3. Wrench: every recorded support wrench asks and is allocated the weight up,
   *    with no residual.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Documents the momentum and support-wrench receipts from a planted and swinging phase of authored push response.
   * @evidence contracts/development/testing.md#behavioral-verification Records floor receipts and support wrench allocations every substep across the push and the following swing.
   * @evidence contracts/development/testing.md#independent-expectations Constant center height requires total normal impulse m g/rate each step. Only planted feet carry it, and the requested and allocated weight agree with zero residual.
   */
  test("while a push response plays, the floor's reaction is recorded from its curves (`AutoMovieEnginePhysicalSpanContacts`) as the linear inverted pendulum's", (): void => {
    const omega: number = Math.sqrt(9.81 / 0.9);
    const t0: number = 0.2;
    const rectangle = [
      { x: -0.12, y: -0.05 },
      { x: 0.12, y: -0.05 },
      { x: 0.12, y: 0.05 },
      { x: -0.12, y: 0.05 },
    ];
    // The recorded span, as the recovery state holds it.
    const input: NonNullable<IAutoMoviePhysicalRecoveryState["span"]> = {
      time: t0,
      center: { x: 0, y: 0.9, z: 0 },
      velocity: { x: 0, y: 0, z: 1.2 },
      omega,
      mass: MASS,
      gravity: 9.81,
      feet: [
        {
          bone: "left",
          side: "left",
          frame: { origin: { x: 0.1, z: 0 }, forward: { x: 0, z: 1 } },
          polygon: rectangle,
        },
        {
          bone: "right",
          side: "right",
          frame: { origin: { x: -0.1, z: 0 }, forward: { x: 0, z: 1 } },
          polygon: rectangle,
        },
      ],
      authored: { position: { x: 0, z: 0 }, velocity: { x: 0, z: 0 } },
      maximumStep: 0.6,
      reactionDelay: 0.1,
      floor: 0,
    };
    const span: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult =
      AutoMovieEnginePhysicalSpanPose.prepareEntry(input).span;
    const trigger = span.branches.find((branch) => branch.kind === "trigger");
    const touchdown = span.branches.find((branch) => branch.kind === "touchdown");
    assert.ok(!!trigger && !!touchdown, "the push steps");
    if (!trigger || !touchdown) return;
    type Bound = Parameters<
      typeof AutoMovieEnginePhysicalSpanContacts.prepareRecord
    >[1];
    function collider(body: string, bone: string): IAutoMovieContactReceipt["a"] {
      return {
        body,
        bone,
        shape: bone,
        material: body === "floor" ? "floor" : "sole",
      };
    }
    const body: AutoMovieEnginePhysicalSpanContacts.ISettingsBody = {
      id: "biped",
      mode: { kind: "simulated" },
      profile: { joints: [] },
    };
    const bound: Bound = {
      ids: ["biped"],
      bones: [["left", "right"]],
      colliders: [
        collider("floor", "floor"),
        collider("biped", "left"),
        collider("biped", "right"),
      ],
      spans: [],
      segments: [[]],
      supportWrenches: [],
    };
    const contacts: IAutoMovieContactReceipt[] = [];
    let active: IAutoMovieContactReceipt[] = [];
    const recovery: Record<string, IAutoMoviePhysicalRecoveryState> = {
      biped: { last: "supported", steps: [], offsets: {}, span: input },
    };
    const play = AutoMovieEnginePhysicalSpanPose.preparePlay(bound, body);
    const record = AutoMovieEnginePhysicalSpanContacts.prepareRecord(
      { rate: RATE, substeps: SUBSTEPS, bodies: [body] },
      bound,
    );
    // From two steps before the trigger, both feet planted, well into the
    // swing: the stance's switch is where a share can go astray.
    const first: number = Math.floor(trigger.time * RATE) - 2;
    const last: number = Math.min(Math.ceil(touchdown.time * RATE), first + 16);
    for (let step: number = first; step <= last; step++) {
      const found: IAutoMovieContactReceipt[] = [];
      for (let substep: number = 1; substep <= SUBSTEPS; substep++) {
        const t = ((step - 1) * SUBSTEPS + substep) / (RATE * SUBSTEPS);
        play(recovery.biped, t);
        record({
          recovery,
          t,
          completed: step / RATE,
          step,
          contacts,
          active,
          found,
        });
      }
      active = found;
    }
    const failures: string[] = [];
    // 1. Each fully played step carries the weight's impulse.
    const weight: number = MASS * 9.81;
    for (let step: number = first + 1; step <= last - 1; step++) {
      let impulse: number = 0;
      for (const receipt of contacts)
        for (const sample of receipt.samples ?? [])
          if (Math.round(sample.start * RATE) === step) impulse += sample.impulse;
      if (
        Math.abs(impulse - weight / RATE) >
        PhysicalTolerance.ACCUMULATED * weight
      )
        failures.push(
          `step ${step}: floor impulse ${impulse} N s, weight ${weight / RATE} N s`,
        );
    }
    // 2. Floor to foot only; nothing on the swinging foot.
    for (const receipt of contacts) {
      const ends: string[] = [receipt.a, receipt.b].map(
        (end) => `${end.body}/${end.bone}`,
      );
      if (
        !ends.includes("floor/floor") ||
        !ends.some((end) => end === "biped/left" || end === "biped/right")
      )
        failures.push(`a receipt joins ${ends}`);
      const bone: string =
        receipt.a.body === "biped" ? receipt.a.bone : receipt.b.bone;
      if (bone === trigger.bone)
        for (const sample of receipt.samples ?? [])
          if (
            sample.start > trigger.time + 1 / RATE &&
            sample.start < touchdown.time - 1 / RATE
          )
            failures.push(
              `the swinging ${bone} carries ${sample.impulse} N s at ${sample.start} s`,
            );
    }
    // 3. The wrench is the reaction, the weight up, borne whole.
    for (const wrench of bound.supportWrenches)
      if (
        Math.abs(wrench.requested.force.y - weight) >
          PhysicalTolerance.ACCUMULATED * weight ||
        Math.abs(wrench.allocated.force.y - weight) >
          PhysicalTolerance.ACCUMULATED * weight ||
        Math.hypot(
          wrench.residual.force.x,
          wrench.residual.force.y,
          wrench.residual.force.z,
        ) > PhysicalTolerance.ROUNDING
      )
        failures.push(
          `a wrench at ${wrench.time} s: ${JSON.stringify(wrench.allocated.force)}`,
        );
    assert.ok(bound.supportWrenches.length > 0, "wrenches recorded");
    assert.deepEqual(failures.slice(0, 8), [], "span contacts");
  });
});
