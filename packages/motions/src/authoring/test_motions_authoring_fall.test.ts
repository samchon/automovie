import { AutoMovieEngineAir, AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightFallen,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pins Flight's terminal descent, timed inflation and touchdown.
 *
 * Scenarios:
 * 1. Measure still-air free falls short of and near terminal speed.
 * 2. Measure a high fall with a canopy and place its opening, inflation and
 *    touchdown in a delayed phase window with authored body keys.
 * 3. Refuse a missed target, insufficient inflation height and an off-clock
 *    canopy opening.
 *
 */
export async function test_motions_authoring_fall(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const g: number = AutoMovieEngineGravity.STANDARD;
  const areaPerAcceleration: number = (2 * body.massModel.mass * g) / AutoMovieEngineAir.DENSITY;
  const terminal: number = 50;
  const canopyTerminal: number = 6;
  const drag: number = areaPerAcceleration / terminal ** 2;
  const short: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { at: { x: 3, y: 20, z: -2 } },
  );
  const high: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { at: { x: 3, y: 2400, z: -2 } },
  );
  const near: IAutoMovieMotionHumanFlightFallen = AutoMovieMotionHumanRefusal.unwrap(
    AutoMovieMotionHumanFlight.measureFall(short, { drag }),
  );
  const far: IAutoMovieMotionHumanFlightFallen = AutoMovieMotionHumanRefusal.unwrap(
    AutoMovieMotionHumanFlight.measureFall(high, { drag }),
  );
  const shortDrop: number = short.entry.posture.root.y;
  const highDrop: number = high.entry.posture.root.y;
  const shortSpeed: number = terminal * Math.sqrt(-Math.expm1((-2 * g * shortDrop) / terminal ** 2));
  TestValidator.predicate("the fall approaches √(g/k) from below", near.speed < far.speed && far.speed <= terminal &&
    nclose(near.speed, shortSpeed, 1e-8) && nclose(far.terminal, terminal, 1e-12) && nclose(far.speed, terminal, 1e-5));
  TestValidator.equals(
    "without a canopy the measure aliases opening to touchdown",
    far.open,
    far.land,
  );

  const inflation: number = 1.2;
  const height: number = 120;
  const canopy: IAutoMovieMotionHumanFlight.ICanopy = {
    height,
    drag: areaPerAcceleration / canopyTerminal ** 2,
    inflation,
  };
  const measured: IAutoMovieMotionHumanFlightFallen = AutoMovieMotionHumanRefusal.unwrap(
    AutoMovieMotionHumanFlight.measureFall(high, { drag, canopy }),
  );
  const expectedOpen: number = (terminal / g) * Math.acosh(Math.exp((g * (highDrop - height)) / terminal ** 2));
  TestValidator.predicate("opens at the requested height and settles to the canopy's speed", nclose(measured.open, expectedOpen, 1e-8) &&
    nclose(measured.speed, canopyTerminal, 1e-5) && measured.land > measured.open + inflation);

  const lead: number = 0.25;
  const phases = AutoMovieMotionHumanPhases.sequence(high, {
    phases: [
      { name: "wait", length: lead, fixed: true, event: false },
      { name: "exit", length: measured.open, fixed: true, event: false },
      { name: "deploy", length: inflation, fixed: true, event: false },
      {
        name: "full",
        length: measured.land - measured.open - inflation,
        fixed: true,
        event: false,
      },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.fall(
    high,
    {
      phases,
      start: "exit",
      open: "deploy",
      end: "end",
      drag,
      canopy,
      keys: [
        {
          time: "deploy",
          posture: {
            yaw: 25,
            pitch: 0,
            roll: 0,
            lift: 0,
            joints: { leftLowerArm: [35, 0, 0] },
          },
        },
        {
          time: "full",
          stop: true,
          posture: {
            yaw: 50,
            pitch: 0,
            roll: 0,
            lift: 0,
            joints: { leftLowerArm: [80, 0, 0] },
          },
        },
      ],
    },
  );
  const opened: number = phases.time("deploy");
  const full: number = phases.time("full");
  const touchdown: number = phases.end;
  TestValidator.equals(
    "the fall has three events",
    part.events.map((event): string => event.name),
    ["opened", "inflated", "touchdown"],
  );
  TestValidator.predicate("events use the delayed action clock", nclose(part.events[0]!.time, opened, 1e-12) &&
    nclose(part.events[1]!.time, full, 1e-12) && nclose(part.events[2]!.time, touchdown, 1e-12));
  TestValidator.equals(
    "touchdown leaves landing support to the next part",
    [part.ends?.kind, part.contacts.length],
    ["airborne", 0],
  );
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(high, {
      phases,
      base: part,
      parts: [],
    }),
  );
  const posture = (t: number): IAutoMovieMotionHumanPosture => read(
    t,
    [],
    undefined,
    high.entry.posture,
  );
  const y = (t: number): number => posture(t).root.y;
  const d: number = 1e-4;
  const beforeOpen: number = (y(opened - d) - y(opened)) / d;
  const afterOpen: number = (y(opened) - y(opened + d)) / d;
  const beforeFull: number = (y(full - d) - y(full)) / d;
  const afterFull: number = (y(full) - y(full + d)) / d;
  const earliestSlowdown: number = canopyTerminal *
    ((terminal / canopyTerminal + Math.tanh(g * inflation / canopyTerminal)) /
      (1 + terminal / canopyTerminal * Math.tanh(g * inflation / canopyTerminal)));
  TestValidator.predicate("the drag ramp preserves speed at both boundaries and slows the fall gradually", nclose(y(opened), height, 0.001) &&
    nclose(beforeOpen, afterOpen, 0.01) && nclose(beforeOpen, terminal, 0.01) &&
    nclose(beforeFull, afterFull, 0.01) && beforeFull > earliestSlowdown && beforeFull < beforeOpen);
  TestValidator.predicate("the displayed fall meets the ground at the measured speed", nclose(y(touchdown - d), canopyTerminal * d, 0.001) &&
    nclose((y(touchdown - 2 * d) - y(touchdown - d)) / d, measured.speed, 0.01));
  TestValidator.predicate("whole-body keys span the transition and hold until touchdown", nclose(posture(opened).yaw, 25, 1e-8) &&
    nclose(posture(full).joints.leftLowerArm![0], 80, 1e-8) && nclose(posture(touchdown - d).yaw, 50, 1e-8));

  const missed: IAutoMovieMotionHumanFlight.IFallMeasure = AutoMovieMotionHumanFlight.measureFall(
    high,
    {
      drag,
      land: {
        type: "world",
        transform: {
          position: { x: 4, y: 0, z: -2 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    },
  );
  const tooLow: IAutoMovieMotionHumanFlight.IFallMeasure = AutoMovieMotionHumanFlight.measureFall(
    high,
    { drag, canopy: { ...canopy, height: 1 } },
  );
  TestValidator.predicate("measure returns the landing miss and low-opening refusals", !missed.success && missed.kind === "reach" && missed.axis === "land" &&
    !tooLow.success && tooLow.kind === "parameter" && tooLow.axis === "canopy.height");
  const badOpen: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanFlight.fall(high, {
        phases,
        start: "exit",
        open: "full",
        end: "end",
        drag,
        canopy,
      }),
  );
  TestValidator.equals(
    "fall refuses an opening named at the full-inflation instant",
    [badOpen?.kind, badOpen?.axis],
    ["parameter", "open"],
  );
}
