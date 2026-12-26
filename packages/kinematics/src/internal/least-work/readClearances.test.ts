import type { IAutoMovieRig, IAutoMovieStagingMeetingLaw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";

test("a slide meeting a panel at zero speed can stop without moving either fixed root", (): void => {
  const interval = { start: 0, end: 1 };
  const half = { x: 0.125, y: 0.125, z: 0.125 };
  const base = createBlockRig({ id: "base", half, mass: 1, sites: [] });
  const head = createBlockRig({ id: "head", half, mass: 2, sites: [] });
  const panel = createBlockRig({ id: "panel", half, mass: null, sites: [] });
  const slider: IAutoMovieRig = {
    ...head, links: [...base.links, ...head.links],
    joints: [{
      id: "rail", parent: base.links[0]!.id, child: head.links[0]!.id,
      frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 2, z: 0 } },
      motion: { type: "axes", axes: [{
        id: "travel", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: -1, most: 1 }, rest: 0,
      }] },
    }],
  };
  const observe = (law: IAutoMovieStagingMeetingLaw, departing: boolean, reverse: boolean) => {
    const driver = placeBody("driver", slider, {}, true);
    const stop = placeBody("stop", panel, {}, true);
    const { staging, schedule, reads } = timeStaging({
      ...TRIAL_SETTING, id: "rail", end: atMoment("end"),
      bodies: reverse ? [stop, driver] : [driver, stop],
      statements: [momentAt("begin", 0), momentAt("end", 1), {
        type: "meeting", id: "contact", during: spanOf(atMoment("begin")), law,
        a: { bodies: [driver.id], only: [{ body: driver.id, part: head.links[0]!.id }] },
        b: { bodies: [stop.id] },
      }],
    });
    const active = Number(reverse);
    const statement = staging.statements.findIndex((one) => one.statement.id === "contact");
    const pieces: AutoMovieKinematicsBaseChecking.IProps["pieces"] = [0, 1].map((body) => ({
      body, interval, holder: -1,
      place: standCurve("place", [0, body === active ? -2.25 : 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      still: new Float64Array(Number(body === active)),
      // The gap starts at 20 mm and goes to zero at the middle. Only the acceleration after it changes.
      coordinates: body === active ? [{
        kind: "scalar", width: 1, times: Float64Array.of(0, 0.5, 1),
        coefficients: Float64Array.of(-0.02, 0.08, -0.08, 0, 0, 0, departing ? -0.08 : 0.08, 0),
      }] : [],
    }));
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) });
    assert.ok(prepared.success);
    const measured = AutoMovieKinematicsClearanceMeasuring.measure({
      staging, schedule, pieces, moving: [{ body: active, interval }], later: [], last: null, prepared: prepared.value,
    });
    assert.ok(measured.success);
    const checked = AutoMovieKinematicsBaseChecking.check({
      staging, schedule, reads, interval, pieces, masses: [], wanted: [], last: null,
      clearances: measured.value.map(({ clearance }) => clearance),
    });
    assert.ok(checked.success);
    const misses = checked.value.answers.clearances.flatMap(({ violations }) => violations);
    return {
      law, departing, active,
      gaps: measured.value.map(({ clearance: c, away }) => [c.answer, c.least, c.worst, away]),
      may: reads.statements[statement]!.may,
      paths: misses.map((miss) => miss.reads),
      spans: checked.value.spans.map(({ unknowns, seconds }) => ({ unknowns, seconds: [...seconds] })),
    };
  };
  const laws = [
    { type: "pass" }, { type: "clear", margin: 0 },
    { type: "solid" }, { type: "solid", moves: "a" }, { type: "solid", moves: "b" },
    { type: "solid", moves: "none" }, { type: "solid", depth: 0.03 },
  ] as const;
  const all = [false, true].flatMap((reverse) =>
    laws.flatMap((law) => [observe(law, false, reverse), observe(law, true, reverse)]));
  const report = JSON.stringify(all);
  for (const { law, departing, active, paths, spans } of all) {
    const missed = !departing && law.type !== "pass" && !(law.type === "solid" && law.depth !== undefined);
    assert.equal(paths.length, Number(missed), report);
    const stops = missed && (law.type === "clear" || (law.type === "solid" && (law.moves === undefined || law.moves === "a")));
    assert.deepEqual(spans.flatMap(({ unknowns }) => unknowns),
      stops ? [{ body: active, root: false, coordinates: Int32Array.of(0) }] : [], report);
  }
});
