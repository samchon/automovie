import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";

import type { AutoMovieHumanFeatureNet } from "../../../generation/AutoMovieHumanFeatureNet";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureNetCreate } from "./humanFeatureNetCreate";

describe("humanFeatureNetCreate", () => {
  // One bump of height 2 over a 10 by 4 mm footprint at the chart's origin: h = 2 (1 - r^2)^3.
  const props: AutoMovieHumanFeatureNet.IProps = {
    name: "bump net",
    templates: [
      {
        name: "bump",
        class: "pad",
        segment: "test surface",
        centre: [0, 0, 0],
        along: [1, 0, 0],
        across: [0, 1, 0],
        extent: { along: 10, across: 4 },
        height: 2,
      },
    ],
    at: (station: number, phase: number): AutoMovieVector3Tuple => [station, phase, 0],
    stations: { start: -12, end: 12 },
    phases: { start: -3, end: 3 },
    rows: 15,
    columns: 9,
    axis: [0, 0, 1],
  };

  test("reads the union at each interior control's Greville abscissa and zeroes the three outer rings", () => {
    const net: IAutoMovieLoftRelief = humanFeatureNetCreate(props);
    assert.deepEqual([net.rows, net.columns, net.heights.length], [15, 9, 135]);
    assert.deepEqual([net.stations, net.phases, net.axis], [props.stations, props.phases, props.axis]);
    assert.equal("bearing" in net, false);
    for (let i: number = 0; i < 15; ++i)
      for (let j: number = 0; j < 9; ++j) {
        // The uniform cubic's control i sits at start + (i - 1) / (n - 3) of the window.
        const s: number = -12 + ((i - 1) / 12) * 24;
        const t: number = -3 + ((j - 1) / 6) * 6;
        const r2: number = (s / 10) ** 2 + (t / 4) ** 2;
        const interior: boolean = i >= 3 && i < 12 && j >= 3 && j < 6;
        const expected: number = interior && r2 < 1 ? 2 * (1 - r2) ** 3 : 0;
        assert.ok(Math.abs(net.heights[i * 9 + j]! - expected) < 1e-15);
      }
  });

  test("records a stand's turn and tilt from the axis toward the turn direction", () => {
    const tilted: AutoMovieVector3Tuple = [Math.SQRT1_2, 0.5, 0.5];
    const net: IAutoMovieLoftRelief = humanFeatureNetCreate({
      ...props,
      stand: { normal: (): AutoMovieVector3Tuple => tilted, turn: [0, 1, 0] },
    });
    // a = +Z, b = +Y, a x b = -X: turn atan2(n . b, n . a) and tilt asin(n . (a x b)).
    assert.deepEqual(net.turn, [0, 1, 0]);
    assert.equal(net.bearing!.turn.length, 135);
    for (const turn of net.bearing!.turn) assert.ok(Math.abs(turn - Math.PI / 4) < 1e-15);
    for (const tilt of net.bearing!.tilt) assert.ok(Math.abs(tilt + Math.PI / 4) < 1e-15);
  });

  test("refuses too few controls, an empty window and a phase window of a whole turn", () => {
    assert.throws(() => humanFeatureNetCreate({ ...props, rows: 6 }), /seven controls or more/);
    assert.throws(() => humanFeatureNetCreate({ ...props, columns: 6 }), /seven controls or more/);
    assert.throws(() => humanFeatureNetCreate({ ...props, stations: { start: 1, end: 1 } }), /stations must increase/);
    assert.throws(() => humanFeatureNetCreate({ ...props, phases: { start: 1, end: 0 } }), /less than a turn/);
    assert.throws(() => humanFeatureNetCreate({ ...props, phases: { start: 0, end: 2 * Math.PI } }), /less than a turn/);
  });
});
