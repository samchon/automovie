import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanSeatedTransitions,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { ankleCrossFixture } from "../../../../tooling/test-runner/src/support/motions/fixtures/ankleCrossFixture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Preserve authored cues and chair support for seated continuations.
 *
 * Scenarios:
 * 1. A rise releases the seat and opens the stand cut on its own clock.
 * 2. A shift keeps seat support and opens another rise at the reseat.
 * 3. An ankle cross keeps the seat and returns the lifted foot before a cut.
 * 4. A standing entry cannot use the grounded rise, and a hold cannot be negative.
 * 5. Three heel beats keep their cadence, the seat, and the two foot supports.
 */
export async function test_motions_everyday_seated_transition_outputs_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {
    seat: {
      at: {
        x: 0,
        y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
        z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
      },
      yaw: 0,
      depth: 0.45,
    },
  });
  const sit: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanSeatedTransitions.sit(
    entry,
  );
  assert.ok(sit.ends?.kind === "seated");
  const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, sit)(
    sit.end - 1e-6,
    [],
    undefined,
    entry.entry.posture,
  );
  const seated = {
    posture,
    base: sit.ends,
    supports: sit.contacts.filter(({ end }) => end === 1),
  };

  const rise: AutoMovieMotionHumanSeatedTransitions.IRise = {
    seatOff: 0.9,
    standing: 2.15,
    seconds: 2.5,
  };
  const raised: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanSeatedTransitions.rise(
    motionActionContext(body, rise, seated),
  );
  assert.equal(raised.ends?.kind, "standing");
  assert.equal(raised.decisive, "standing");
  assert.equal(raised.end, rise.seconds);
  assert.equal(
    raised.events.find(({ name }) => name === "seatOff")?.time,
    rise.seatOff,
  );
  assert.equal(
    raised.events.find(({ name }) => name === "standing")?.time,
    rise.standing,
  );
  const released = raised.contacts.find(({ kind }) => kind === "seat");
  assert.ok(released && nclose(released.end * raised.end, rise.seatOff));
  assert.equal(raised.interrupts.stand?.[0]?.window.start, "standing");

  const shift: AutoMovieMotionHumanSeatedTransitions.IShift = {
    by: 0.05,
    seatOff: 0.16,
    seatContact: 0.71,
    seconds: 0.9,
  };
  const shiftContext = motionActionContext(body, shift, seated);
  const shifted: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanSeatedTransitions.shift(shiftContext);
  assert.equal(shifted.ends, shiftContext.entry.base);
  assert.equal(shifted.decisive, "seatContact");
  assert.equal(shifted.end, shift.seconds);
  assert.equal(
    shifted.events.find(({ name }) => name === "seatOff")?.time,
    shift.seatOff,
  );
  assert.equal(
    shifted.events.find(({ name }) => name === "seatContact")?.time,
    shift.seatContact,
  );
  const supported = shifted.contacts.find(({ kind }) => kind === "seat");
  assert.ok(supported?.start === 0 && supported.end === 1);
  assert.equal(shifted.interrupts.rise?.[0]?.window.start, "seatContact");

  const fixture = ankleCrossFixture();
  const crossSit = motionActionContext(fixture.body, {
    seat: fixture.seat,
    back: "slump" as const,
  });
  const crossSeat = AutoMovieMotionHumanSeatedTransitions.sit(crossSit);
  assert.ok(crossSeat.ends?.kind === "seated");
  const crossPosture = AutoMovieMotionHumanEvaluator.prepareRead(fixture.body, crossSeat)(
    crossSeat.end - 1e-6,
    [],
    undefined,
    crossSit.entry.posture,
  );
  const cross = motionActionContext(
    fixture.body,
    { hold: 0.5 },
    {
      base: crossSeat.ends,
      posture: crossPosture,
      supports: crossSeat.contacts.filter(({ end }) => end === 1),
      tempo: 1.25,
    },
  );
  const crossed: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee(cross);
  const contact: number = 0.85 * 1.25;
  const release: number = contact + 0.5;
  assert.ok(nclose(crossed.end, release + contact));
  assert.equal(crossed.ends, cross.entry.base);
  assert.equal(crossed.decisive, "ankleContact");
  assert.deepEqual(
    crossed.events.map(({ name }) => name),
    ["ankleContact", "ankleRelease", "footDown"],
  );
  assert.ok(nclose(crossed.events[0]!.time, contact));
  assert.ok(nclose(crossed.events[1]!.time, release));
  assert.ok(nclose(crossed.events[2]!.time, crossed.end));
  const bearing = crossed.contacts.find(
    ({ kind, part }) => kind === "bear" && part === "rightFoot",
  );
  assert.ok(
    bearing?.support.kind === "person" && bearing.support.bone === "leftUpperLeg",
  );
  assert.ok(nclose(bearing.start * crossed.end, contact));
  assert.ok(nclose(bearing.end * crossed.end, release));
  for (const part of ["seat", "leftFoot"] as const) {
    const kept = crossed.contacts.filter((window) => window.part === part);
    assert.equal(kept.length, 1);
    assert.ok(kept[0]?.start === 0 && kept[0].end === 1);
  }
  assert.ok(crossed.contacts.some(({ part, kind, end, support }) =>
    part === "rightFoot" && kind === "plant" && end === 1 && support.kind === "ground"));
  assert.equal(crossed.accepts?.sit?.[0]?.window.start, "seated");
  assert.equal(crossed.interrupts.rise?.[0]?.window.start, "footDown");

  assert.equal(
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanSeatedTransitions.rise(motionActionContext(body, rise)),
    )?.kind,
    "base",
  );
  assert.equal(
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee({
        ...cross,
        params: { hold: -0.01 },
      }),
    )?.axis,
    "seconds",
  );

  const heel = motionActionContext(
    body,
    { side: "left", count: 3, cadence: 5, amplitude: 6 } as const,
    { ...seated, tempo: 1.25 },
  );
  const bounced = AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce(heel);
  assert.equal(bounced.ends, heel.entry.base);
  assert.equal(bounced.decisive, "heelDown");
  assert.ok(nclose(bounced.end, 0.6));
  assert.deepEqual(
    bounced.events.map(({ name }) => name),
    ["heelPeak", "heelDown"],
  );
  assert.ok(nclose(bounced.events[0]!.time, 0.1));
  assert.ok(nclose(bounced.events[1]!.time, 0.6));
  const ball = bounced.contacts.find(
    ({ part, socket }) => part === "leftFoot" && socket === "ball",
  );
  assert.ok(ball?.start === 0 && ball.end === 1);
  for (const part of ["seat", "rightFoot"] as const) {
    const kept = bounced.contacts.find((window) => window.part === part);
    assert.ok(kept?.start === 0 && kept.end === 1);
  }
  assert.equal(bounced.interrupts.rise?.[0]?.window.start, "heelDown");
}
