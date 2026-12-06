import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeManoeuvre } from "../../core/AutoMovieArchetypeManoeuvre";
import { rateManoeuvre } from "./rateManoeuvre";

const ARC: AutoMovieArchetypeManoeuvre.IArc = { centre: { x: 0, y: 0, z: 0 }, radius: 6, bearing: 0, sweep: 180, start: 1, end: 5 };

test("sweeps |sweep| over the window, in radians a second, either way round", (): void => {
  // Half a turn in 4 s is pi / 4 rad/s.
  assert.ok(Math.abs(rateManoeuvre("horse", ARC) - Math.PI / 4) <= 1e-15);
  assert.equal(rateManoeuvre("horse", { ...ARC, sweep: -180 }), rateManoeuvre("horse", ARC));
});

test("refuses a window that does not run forward, or no radius, at its end", (): void => {
  for (const arc of [{ ...ARC, end: 1 }, { ...ARC, end: 0.5 }, { ...ARC, radius: 0 }])
    assert.throws(() => rateManoeuvre("horse", arc), {
      name: "AutoMovieArchetypeRefusal",
      axis: "end",
      value: arc.end,
      feasible: { kind: "range", minimum: 1, maximum: null, unit: "s" },
    });
});
