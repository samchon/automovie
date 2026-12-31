import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readTerm } from "../approach-laying/readTerm";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { playSteps } from "./playSteps";

test("a single swinging hinge returns to its keyed fold between two supports", () => {
  const length = 0.45;
  const from = 0.088;
  const to = 0.452;
  const end = 0.992;
  const key = (second: number, value: number) => ({
    at: atMoment("start", second),
    values: [{ of: "joint-1", axis: "turn", value, rate: 0 }],
  });
  const stand = (name: string, a: number, b: number) =>
    meetAt(name, spanOf(atMoment("start", a), atMoment("start", b)), TRIAL_WORLD, onBody("leg", "tip"));
  withTimed({
    ...TRIAL_SETTING,
    id: "swing",
    end: atMoment("end"),
    bodies: [placeBody("leg", drawChain("leg", [{ length }]), {
      place: { position: { ...TRIAL_ORIGIN.position, y: length }, rotation: turnBy("z", 180) },
    }, true)],
    statements: [
      momentAt("start", 0), momentAt("end", end),
      stand("before", 0, from), stand("after", to, end),
      baseOf("fold", "leg", spanOf(atMoment("start")), [
        key(0, 0), key(from, 0), key((from + to) / 2, 68.7), key(to, 0), key(end, 0),
      ]),
    ],
  }, (timed) => {
    const result = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
    assert.equal(result.type, "played");
    assert.deepEqual(result.checked.violations, []);
    const curve = result.movement.pieces.find((one) => one.body === 0)!.coordinates[0]!;
    const fold = (t: number) => readTerm(curve, t, "right")[0];
    let peak = -Infinity;
    for (let i = 0; i <= 100; ++i) peak = Math.max(peak, fold(from + (to - from) * i / 100));
    assert.ok(Math.abs(peak - 68.7) <= 5.7, String(peak));
    for (const [a, b] of [[0, from], [to, end]] as const) {
      const middle = fold((a + b) / 2);
      for (let i = 0; i <= 40; ++i) {
        const angle = fold(a + (b - a) * i / 40);
        const slip = 2 * length * Math.abs(AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(angle - middle) / 2));
        const gap = length * (1 - AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(angle)));
        assert.ok(Math.max(gap, slip) <= TRIAL_SETTING.tolerance.distance);
      }
      assert.ok(Math.abs(readTerm(curve, a, "right")[1]) <= 1e-8);
      assert.ok(Math.abs(readTerm(curve, b, "left")[1]) <= 1e-8);
    }
  });
});
