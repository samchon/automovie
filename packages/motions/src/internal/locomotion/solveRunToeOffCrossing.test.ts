import { AutoMovieEngineFilmTolerance, AutoMovieEngineMath } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IRunToeOffCrossing } from "./IRunToeOffCrossing";
import type { ISolveRunToeOffCrossingProps } from "./ISolveRunToeOffCrossingProps";
import { solveRunToeOffCrossing } from "./solveRunToeOffCrossing";

// A trailing foot about its ball, in metres from the ankle: the ball 0.14 m
// ahead of and 0.07 m below the ankle, the heel 0.08 m below it, the ankle
// trailing the hip by 0.6 m and the hip 0.85 m over the floor. The reach falls
// as the push grows to about 92°, then rises again near 144°.
const MTP_Z: number = 0.14;
const MTP_Y: number = -0.07;
const HEEL_Y: number = -0.08;
const TRAIL: number = 0.6;
const LANDING: number = 0.85;

/** The reach at a push, rounded as `preparePlanRunStance` rounds it. */
function reach(push: number): number {
  const zm: number = -MTP_Z;
  const ym: number = -MTP_Y;
  const height: number = MTP_Y - HEEL_Y;
  const r: number = (-push * Math.PI) / 180;
  const cosine: number = Math.cos(r);
  const sine: number = Math.sin(r);
  const atZ: number = zm * cosine - ym * sine;
  const atY: number = height + (zm * sine + ym * cosine);
  return Math.hypot(-TRAIL + MTP_Z + atZ, LANDING - atY);
}

function props(
  contact: number,
  low: number,
  high: number,
): ISolveRunToeOffCrossingProps {
  return {
    ahead: -TRAIL + MTP_Z,
    height: LANDING - (MTP_Y - HEEL_Y),
    z: -MTP_Z,
    y: -MTP_Y,
    contact,
    low,
    high,
  };
}

function settled(contact: number, low: number, high: number): IRunToeOffCrossing {
  const crossing: IRunToeOffCrossing | undefined = solveRunToeOffCrossing(
    props(contact, low, high),
  );
  assert.ok(crossing !== undefined, `no crossing for contact ${contact}`);
  return crossing;
}

test("puts the root where the measured reach meets the contact length", () => {
  for (const push of [5, 25, 40, 60, 85]) {
    const crossing: IRunToeOffCrossing = settled(reach(push), 0, 90);
    assert.ok(
      Math.abs(crossing.root - push) <= 1e-9,
      `${crossing.root} against ${push}`,
    );
    assert.ok(crossing.band > 0 && crossing.band < 1e-9, `${crossing.band}`);
  }
});

test("classifies every push outside the band as the measured reach does", () => {
  const contact: number = reach(40);
  const crossing: IRunToeOffCrossing = settled(contact, 0, 90);
  for (let i: number = 0; i <= 9000; ++i) {
    const push: number = i / 100;
    if (Math.abs(push - crossing.root) <= crossing.band) continue;
    assert.equal(reach(push) > contact, push < crossing.root, `push ${push}`);
  }
  for (const offset of [2, 4, 16, 1024]) {
    const below: number = crossing.root - offset * crossing.band;
    const above: number = crossing.root + offset * crossing.band;
    assert.equal(reach(below) > contact, true, `below by ${offset} bands`);
    assert.equal(reach(above) > contact, false, `above by ${offset} bands`);
  }
});

test("lets a bisection return the literal search's push", () => {
  // The planner's search, reading the reach at every midpoint, against the
  // same search reading it only inside the band: same midpoints, same end.
  // At the film's half-degree refinement no midpoint of these brackets comes
  // within the band, so the banded search reads no reach at all; at 1e-13°
  // the last halvings fall inside it and read the reach as the literal one.
  for (const push of [5, 25, 40, 60, 85]) {
    const contact: number = reach(push);
    const crossing: IRunToeOffCrossing = settled(contact, 0, 90);
    let measured: number = 0;
    function longer(degrees: number): boolean {
      if (Math.abs(degrees - crossing.root) > crossing.band)
        return degrees < crossing.root;
      ++measured;
      return reach(degrees) > contact;
    }
    for (const tolerance of [AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE, 1e-13]) {
      measured = 0;
      const literal: number = AutoMovieEngineMath.bracketedBisection(
        (degrees: number): boolean => reach(degrees) > contact,
        0,
        90,
        tolerance,
        "lower",
      );
      const banded: number = AutoMovieEngineMath.bracketedBisection(
        longer,
        0,
        90,
        tolerance,
        "lower",
      );
      assert.equal(banded, literal, `push ${push} at ${tolerance}`);
      if (tolerance === AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE)
        assert.equal(measured, 0, `reach reads for push ${push}`);
    }
  }
});

test("refuses a bracket holding both crossings", () => {
  assert.equal(solveRunToeOffCrossing(props(reach(40), 0, 180)), undefined);
});

test("refuses a bracket whose only crossing rises", () => {
  // Past the lowest reach near 92° the reach rises through the same length.
  const rising: number = 2 * 92.14 - 40;
  assert.equal(
    solveRunToeOffCrossing(props(reach(40), rising - 10, rising + 10)),
    undefined,
  );
});

test("refuses a contact length the circle never reaches", () => {
  assert.equal(solveRunToeOffCrossing(props(2, 0, 90)), undefined);
  assert.equal(solveRunToeOffCrossing(props(0, 0, 90)), undefined);
});

test("refuses a degenerate circle", () => {
  assert.equal(
    solveRunToeOffCrossing({
      ahead: 0,
      height: 0,
      z: 0,
      y: 0,
      contact: 0.5,
      low: 0,
      high: 90,
    }),
    undefined,
  );
});
