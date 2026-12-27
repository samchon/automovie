import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { seeFrame } from "../frame-moving/seeFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import type { IStraightRun } from "./IStraightRun";
import { leadTargets } from "./leadTargets";
import { straightLine } from "./straightLine";

const START = 0;
const END = 2;

/** An arm of two hinges on its bowed way, and the run that draws its end to the line. */
function withRun(work: (timed: ITimed, pieces: IMovement["pieces"], run: IStraightRun) => void): void {
  withTimed({
    ...TRIAL_SETTING, id: "line", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 60), {}, true)],
    statements: [momentAt("begin", START), momentAt("end", END),
      goalOnPlace("reaches", atMoment("end"), onBody("arm", "tip"), { x: -0.6, y: 0, z: 1.5 })],
  }, (timed) => {
    const base: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
    const { movement } = leadTargets(timed, base, 0);
    const statement = timed.staging.statements.length - 1;
    for (const peak of [0.4, 0.5])
      for (const share of [null, 0.7, 1])
        work(timed, movement.pieces, {
          target: 0, statement, straight: 1, time: { begin: START, peak, share, stop: null },
          movers: [0, 1].map((freedom) => ({ body: 0, freedom, start: START })),
        });
  });
}

test("the line joins both ends with their own speeds and asks one step for its time and one for each second", () => {
  const shape = vi.spyOn(AutoMovieKinematicsEasedStep, "shape");
  try {
    withRun((timed, pieces, run) => {
      const { statement, time } = run;
      const of = (shapeStep: typeof timed.passes.shapeStep) =>
        acceptStaged(straightLine({ ...timed, passes: { ...timed.passes, shapeStep } }, pieces, run, END));
      shape.mockClear();
      const other = of((props) => shape(props));
      assert.equal(shape.mock.calls.length, 1, "the step that is met tells the speed at the target");
      const own = of(AutoMovieKinematicsEasedStep.shape);
      const seconds = [0, 1e-6, 0.3, 1, 1.7, END - 1e-6, END];
      const drawn = seconds.map((second) => acceptStaged(own.at(second)));
      assert.equal(shape.mock.calls.length, 1, "the service prepares its peak once");
      for (const [index, second] of seconds.entries()) {
        const wanted = acceptStaged(other.at(second));
        // The start itself is at rest and needs no step.
        assert.equal(shape.mock.calls.length, 1 + index);
        for (const key of ["original", "place"] as const)
          for (const axis of ["x", "y", "z"] as const)
            assert.ok(Object.is(drawn[index]![key][axis], wanted[key][axis]), `${key}.${axis} at ${second} s with ${JSON.stringify(time)}`);
        assert.ok(Object.is(drawn[index]!.beside(V.scale(wanted.place, 1.1)), wanted.beside(V.scale(wanted.place, 1.1))));
      }

      // The line has the place and the speed of the frame at each end, whatever the step has there.
      for (const [second, inside, side] of [[START, 1, "right"], [END, 5, "left"]] as const) {
        const seen = acceptStaged(seeFrame(timed, pieces, statement, second, side));
        const [end, beside] = [drawn[seconds.indexOf(second)]!, drawn[inside]!];
        assert.ok(V.distance(end.place, seen.place) <= 1e-12, `place at ${second} s with ${JSON.stringify(time)}`);
        const speed = V.scale(V.subtract(beside.place, end.place), 1 / (seconds[inside]! - second));
        assert.ok(V.distance(speed, seen.rate) <= 1e-4, `${JSON.stringify({ time, second, speed, rate: seen.rate })}`);
      }
    });
  } finally {
    shape.mockRestore();
  }
});

test("a run that sets off at its target has no line and no speed of its own", () => {
  withRun((timed, pieces, run) => {
    const line = acceptStaged(straightLine(timed, pieces, { ...run, movers: [{ body: 0, freedom: 0, start: END }] }, END));
    assert.equal(line.start, END);
  });
});
