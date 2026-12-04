import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AutoMovieEngineLoftRelief } from "@automovie/engine";

import {
  AutoMovieHumanFeatureNet,
  AutoMovieHumanFeatureTemplate,
} from "../index";

describe("Feature relief net", () => {
  const props: AutoMovieHumanFeatureNet.IProps = {
    name: "ridge net",
    templates: [
      AutoMovieHumanFeatureTemplate.curve(
        [
          [-30, 0, 0],
          [0, 0, 0],
          [30, 0, 0],
        ],
        {
          name: "straight ridge",
          class: "pad",
          segment: "test surface",
          outward: [0, 0, 1],
          half: 4,
          height: 2,
        },
      ),
    ],
    at: (station, phase) => [station, 4 * phase, 0],
    stations: { start: -45, end: 45 },
    phases: { start: -3, end: 3 },
    rows: 93,
    columns: 51,
    axis: [0, 0, 1],
  };

  it("approximates the authored ridge and keeps the outer rings clear", () => {
    const net = AutoMovieHumanFeatureNet.create(props);
    assert.deepEqual(
      [net.stations, net.phases, net.rows, net.columns],
      [{ start: -45, end: 45 }, { start: -3, end: 3 }, 93, 51],
    );

    // On the plateau y = 4 × phase and the half width is 4 mm. The
    // spline error is at most h² max|f″| / 6, with h = 0.125 rad.
    const bound: number = 0.03125;
    for (const station of [-20, 0, 20])
      for (const phase of [-0.9, -0.4, 0, 0.33, 0.75]) {
        const expected: number = 2 * (1 - phase ** 2) ** 3;
        const [height] = AutoMovieEngineLoftRelief.height(net, station, phase);
        assert.ok(Math.abs(height - expected) <= bound + 1e-12);
      }
    for (const phase of [-1.6, 1.6])
      assert.ok(AutoMovieEngineLoftRelief.height(net, 0, phase)[0] === 0);
    for (const [index, height] of net.heights.entries()) {
      const row: number = Math.floor(index / net.columns);
      const column: number = index % net.columns;
      if (
        row < 3 ||
        row >= net.rows - 3 ||
        column < 3 ||
        column >= net.columns - 3
      )
        assert.ok(height === 0);
    }
  });

  it("refuses too few controls and a full-turn phase window", () => {
    assert.throws(
      () => AutoMovieHumanFeatureNet.create({ ...props, rows: 6 }),
      /seven controls or more/,
    );
    assert.throws(
      () =>
        AutoMovieHumanFeatureNet.create({
          ...props,
          phases: { start: 0, end: 2 * Math.PI },
        }),
      /less than a turn/,
    );
  });
});
