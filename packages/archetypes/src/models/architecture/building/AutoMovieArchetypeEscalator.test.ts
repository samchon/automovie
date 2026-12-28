import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeEscalator } from "./AutoMovieArchetypeEscalator";

/** What rounding leaves of a placed part, metres. */
const PLACED: number = 1e-6;

describe("AutoMovieArchetypeEscalator band", (): void => {
  test("keeps speed and explicit transition choices independent of the bound rise", () => {
    for (const [speed, level, transition] of [
      [0.65, 3, undefined], [0.75, 4, undefined],
      [0.5, 5, { level: 5, lowerRadius: 1.1, upperRadius: 1.3 }],
    ] as const) {
      const part = AutoMovieArchetypeEscalator.part({
        rise: { dimension: "storey" }, speed, transition, build: { pitch: 0.35 },
      });
      const fixture = openPartFixture({
        escalator: A.use(part, {
          draw: { family: "tower", units: { storey: "m" }, fixed: { storey: 7 } },
        }),
      });
      try {
        const curve = fixture.port("escalator", "lowerCurve");
        assert.ok(Math.abs(curve.at[2] - level * 0.35) < PLACED, `${speed}: ${curve.at}`);
      } finally {
        fixture.close();
      }
    }
  });

  test("selects the level run from the bound rise on either side of six metres", () => {
    const part = AutoMovieArchetypeEscalator.part({
      rise: { dimension: "storey" }, speed: 0.5, build: { pitch: 0.4 },
    });
    for (const [storey, count] of [[6, 2], [6.000000000000001, 3], [7, 3], [5, 2], [6, 2]] as const) {
      const fixture = openPartFixture({
        escalator: A.use(part, {
          draw: { family: "tower", units: { storey: "m" }, fixed: { storey } },
        }),
      });
      try {
        const curve = fixture.port("escalator", "lowerCurve");
        assert.ok(Math.abs(curve.at[2] - count * 0.4) < PLACED, `rise ${storey}: ${curve.at}`);
        const landing = fixture.port("escalator", "upperLanding");
        assert.ok(Math.abs(landing.at[1] - storey) < PLACED, `rise ${storey}: ${landing.at}`);
      } finally {
        fixture.close();
      }
    }
  });

  test("carries a level step and both grips through the bends and back under the landings", () => {
    const part = AutoMovieArchetypeEscalator.part({
      width: 1, rise: 4, handrail: 1, incline: 30, railOffset: 0.1,
      build: { pitch: 0.4, turn: 0.35 },
      transition: { level: 2, lowerRadius: 1, upperRadius: 1 },
    });
    const slope = Math.PI / 6;
    const climb = (4 - 2 * (1 - Math.cos(slope))) / Math.sin(slope);
    const top = 1.6 + 2 * slope + climb;
    const end = 1.6 + 2 * Math.sin(slope) + climb * Math.cos(slope);
    const halfLap = top + 0.35 * Math.PI;
    const fixture = openPartFixture({ escalator: part });
    try {
      const stationary = fixture.port("escalator", "lowerLanding");
      for (const [run, y, z] of [
        [0, 0, 0],
        [0.1, 0, 0.1],
        [0.8 + slope, 1 - Math.cos(slope), 0.8 + Math.sin(slope)],
        [top / 2, 2, end / 2],
        [top - 0.4, 4, end - 0.4],
        [halfLap, 3.3, end],
        [halfLap + top, -0.7, 0],
        [2 * halfLap, 0, 0],
      ] as const) {
        const step = fixture.port("escalator", "step0", { run });
        assert.ok(Math.hypot(step.at[0], step.at[1] - y, step.at[2] - z) < PLACED, `run ${run}: ${step.at}`);
        assert.ok(Math.hypot(step.out[0], step.out[1] - 1, step.out[2]) < PLACED);
        for (const [grip, x] of [["leftGrip0", 0.6], ["rightGrip0", -0.6]] as const) {
          const at = fixture.port("escalator", grip, { run }).at;
          assert.ok(Math.hypot(at[0] - x, at[1] - y - 1, at[2] - z) < PLACED, grip);
        }
        assert.deepEqual(fixture.port("escalator", "lowerLanding", { run }), stationary);
      }
    } finally {
      fixture.close();
    }
  });

  test("climbs in level steps from comb to comb and comes back below, at any size", (): void => {
    for (const {
      incline,
      rise,
      width,
      plate,
      pitch = AutoMovieArchetypeEscalator.BUILD.pitch,
      turn,
      transition,
    } of [
      {
        incline: 30,
        rise: 4,
        width: 1,
        plate: 0.05,
        turn: 0.35,
        transition: { level: 2, upperRadius: 1, lowerRadius: 1 },
      },
      {
        incline: 40,
        rise: 3,
        width: 0.6,
        plate: 0.03,
        pitch: 0.35,
        turn: 0.4,
        transition: { level: 3, upperRadius: 1.2, lowerRadius: 0.9 },
      },
    ]) {
      const part = AutoMovieArchetypeEscalator.part({
        incline,
        rise,
        width,
        plate,
        transition,
        build: { pitch, turn },
        handrail: 1,
        mass: 7500,
        landing: 1,
        railOffset: 0.1,
        railDiameter: 0.08,
      });
      const fixture = openPartFixture({ escalator: part });
      try {
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id: "escalator" },
            { type: "affordances" },
          ),
        );
        const steps = affordances.filter(({ id }) => /^step\d+$/.test(id));
        const slope: number = (incline * Math.PI) / 180;
        const { level, upperRadius, lowerRadius } = transition;
        const flat: number = level * pitch;
        const straight: number =
          (rise - (upperRadius + lowerRadius) * (1 - Math.cos(slope))) / Math.sin(slope);
        const endZ: number =
          2 * flat +
          Math.sin(slope) * (lowerRadius + upperRadius) +
          Math.cos(slope) * straight;
        const top = 2 * flat + (lowerRadius + upperRadius) * slope + straight;
        const halfLap = top + Math.PI * turn;
        const expectedSteps = Math.ceil(2 * halfLap / pitch);
        assert.equal(steps.length, expectedSteps);

        // Height and distance along the floor for a station measured over the steps.
        const ascent = (s: number): readonly [number, number] => {
          if (s <= flat) return [0, s];
          if (s >= top - flat) return [rise, endZ - (top - s)];
          if (s < flat + lowerRadius * slope) {
            const angle = (s - flat) / lowerRadius;
            return [lowerRadius * (1 - Math.cos(angle)), flat + lowerRadius * Math.sin(angle)];
          }
          if (s > top - flat - upperRadius * slope) {
            const angle = (top - flat - s) / upperRadius;
            return [rise - upperRadius * (1 - Math.cos(angle)), endZ - flat - upperRadius * Math.sin(angle)];
          }
          const along = s - flat - lowerRadius * slope;
          return [
            lowerRadius * (1 - Math.cos(slope)) + along * Math.sin(slope),
            flat + lowerRadius * Math.sin(slope) + along * Math.cos(slope),
          ];
        };
        const station = (s: number): readonly [number, number] => {
          if (s <= top) return ascent(s);
          if (s < halfLap) {
            const angle = (s - top) / turn;
            return [rise - turn * (1 - Math.cos(angle)), endZ + turn * Math.sin(angle)];
          }
          if (s <= halfLap + top) {
            const [y, z] = ascent(halfLap + top - s);
            return [y - 2 * turn, z];
          }
          const angle = (s - halfLap - top) / turn;
          return [-turn * (1 + Math.cos(angle)), -turn * Math.sin(angle)];
        };
        const reader = requireArchetypeFixture(fixture.compiler.parts.prepare("escalator", {
          ports: steps.map(({ id }) => id), controls: [],
        }));
        try {
          const { ports } = requireArchetypeFixture(reader.pose({}));
          for (let k = 0; k < steps.length; ++k) {
            const [y, z] = station(k * 2 * halfLap / steps.length);
            const { xyz, xyzw } = ports[`step${k}`]!;
            assert.ok(2 * Math.hypot(xyzw[0], xyzw[2]) < PLACED, `${k} stays level`);
            assert.ok(Math.abs(xyz[0]) < PLACED, `${k} centered`);
            assert.ok(Math.abs(xyz[1] - y) < PLACED, `${k} height`);
            assert.ok(Math.abs(xyz[2] - z) < PLACED, `${k} along`);
          }
        } finally {
          reader.close();
        }
        const grip = fixture.port("escalator", "leftGrip0").at;
        const first = fixture.port("escalator", "step0").at;
        assert.ok(
          Math.hypot(grip[0] - width / 2 - 0.1, grip[1] - (first[1] + 1), grip[2] - first[2]) <
            PLACED,
        );
      } finally {
        fixture.close();
      }
      assertPartDetail(part, {
        ports: ["step0", "leftGrip0"],
        label: `escalator-${incline}`,
      });
    }
  });
});
