import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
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
        escalator: AutoMovieArchetypePart.use(part, {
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
        escalator: AutoMovieArchetypePart.use(part, {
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
    const params = {
      width: 1, rise: 4, handrail: 1, incline: 30, railOffset: 0.1,
      plate: 0.05, landing: 1, mass: 7500, railDiameter: 0.08,
      build: { pitch: 0.4, turn: 0.35 },
      transition: { level: 2, lowerRadius: 1, upperRadius: 1 },
    };
    const part = AutoMovieArchetypeEscalator.part(params);
    const model = prepareArchetype(AutoMovieArchetypeEscalator.create(params, 6));
    const slope = Math.PI / 6;
    const climb = (4 - 2 * (1 - Math.cos(slope))) / Math.sin(slope);
    const half = params.build.pitch / 2;
    const flat = 0.8 - half;
    const top = 2 * flat + 2 * slope + climb;
    const end = 1.6 + 2 * Math.sin(slope) + climb * Math.cos(slope);
    const halfLap = top + 0.35 * Math.PI;
    const fixture = openPartFixture({ escalator: part });
    try {
      const stationary = fixture.port("escalator", "lowerLanding");
      const upper = fixture.port("escalator", "upperLanding");
      const waypoints = [
        "lowerLanding", "lowerCurve", "inclineFoot", "inclineHead", "upperCurve", "upperLanding",
      ] as const;
      for (const runs of ["up", "down"] as const) {
        const way = AutoMovieArchetypeEscalator.way({
          id: "storeys", lower: ["lobby"], upper: ["arcade"], runs, height: 2.8,
        });
        assert.deepEqual(way, {
          id: "storeys", from: ["lobby"], to: ["arcade"], points: waypoints, height: 2.8,
          direction: runs === "up" ? "from-to" : "to-from",
        });
      }
      const stops = [0, flat, flat + slope, top - flat - slope, top - flat, top];
      for (const [i, name] of waypoints.entries()) {
        const run = stops[i]!;
        const edge = i === 0 ? params.landing / 2 + half : i === 5 ? -params.landing / 2 - half : 0;
        const { y, z } = model.site(name);
        const point = fixture.port("escalator", name).at;
        assert.ok(Math.hypot(point[0], point[1] - y, point[2] - z) < PLACED, name);
        const tread = model.site("step0", { run: [run] });
        assert.ok(Math.hypot(tread.x, tread.y - y, tread.z - z - edge) < PLACED,
          `${name} at ${run} m: ${tread.y}, ${tread.z} expected ${y}, ${z + edge}`);
        const at = fixture.port("escalator", "step0", { run }).at;
        assert.ok(Math.hypot(at[0], at[1] - y, at[2] - z - edge) < PLACED, name);
      }
      for (const [run, y, z] of [
        [0, 0, half],
        [0.1, 0, half + 0.1],
        [flat, 0, 0.8],
        [flat + slope, 1 - Math.cos(slope), 0.8 + Math.sin(slope)],
        [top / 2, 2, end / 2],
        [top - flat - slope, 3 + Math.cos(slope), end - 0.8 - Math.sin(slope)],
        [top - flat, 4, end - 0.8],
        [top - 0.4, 4, end - half - 0.4],
        [top, 4, end - half],
        [halfLap, 3.3, end - half],
        [halfLap + top, -0.7, half],
        [2 * halfLap, 0, half],
      ] as const) {
        const step = fixture.port("escalator", "step0", { run });
        const tread = model.site("step0", { run: [run] });
        assert.ok(Math.hypot(tread.x, tread.y - y, tread.z - z) < PLACED, `step at ${run} m`);
        assert.ok(Math.hypot(step.at[0], step.at[1] - y, step.at[2] - z) < PLACED, `run ${run}: ${step.at}`);
        assert.ok(Math.hypot(step.out[0], step.out[1] - 1, step.out[2]) < PLACED);
        for (const [grip, x] of [["leftGrip0", 0.6], ["rightGrip0", -0.6]] as const) {
          const at = fixture.port("escalator", grip, { run }).at;
          const handle = model.site(grip, { run: [run] });
          assert.ok(Math.hypot(handle.x - x, handle.y - y - 1, handle.z - z) < PLACED, grip);
          assert.ok(Math.hypot(at[0] - x, at[1] - y - 1, at[2] - z) < PLACED, grip);
        }
        assert.deepEqual(fixture.port("escalator", "lowerLanding", { run }), stationary);
        assert.deepEqual(fixture.port("escalator", "upperLanding", { run }), upper);
      }
    } finally {
      fixture.close();
    }
  });

  test("locates both ends of the incline on every rated transition", () => {
    for (const [speed, incline, rise, level, lower, upper] of [
      [0.5, 35, 6, 2, 1, 1], [0.5, 30, 7, 3, 1, 1],
      [0.65, 27.3, 4, 3, 1, 1.5], [0.75, 30, 7, 4, 2, 2.6],
    ] as const) {
      const params = {
        speed, incline, rise, width: 1, handrail: 1, railOffset: 0.1,
        plate: 0.05, landing: 1, mass: 7500, railDiameter: 0.08, build: { pitch: 0.4 },
      };
      const model = prepareArchetype(AutoMovieArchetypeEscalator.create(params, 6));
      const fixture = openPartFixture({ escalator: AutoMovieArchetypeEscalator.part(params) });
      try {
        const angle = incline * Math.PI / 180;
        const drop = 1 - Math.cos(angle);
        const climb = (rise - (lower + upper) * drop) / Math.sin(angle);
        const floor = level * params.build.pitch;
        const foot = floor + lower * Math.sin(angle);
        const head = foot + climb * Math.cos(angle);
        const end = head + upper * Math.sin(angle) + floor;
        const first = floor - params.build.pitch / 2 + lower * angle;
        const last = first + climb;
        for (const [name, run, y, z] of [
          ["inclineFoot", first, lower * drop, foot],
          ["inclineHead", last, rise - upper * drop, head],
          ["upperCurve", last + upper * angle, rise, end - floor],
        ] as const) {
          const site = model.site(name);
          const step = model.site("step0", { run: [run] });
          assertTriple([site.x, site.y, site.z], [0, y, z], name);
          assertTriple([step.x, step.y, step.z], [0, y, z], "model tread");
          assertTriple(fixture.port("escalator", name).at, [0, y, z], name);
          assertTriple(fixture.port("escalator", "step0", { run }).at, [0, y, z], "part tread");
        }
        const landing = model.site("upperLanding");
        assertTriple([landing.x, landing.y, landing.z], [0, rise, end + 0.5], "upper landing");
        assertTriple(fixture.port("escalator", "upperLanding").at, [0, rise, end + 0.5], "part landing");
      } finally {
        fixture.close();
      }
    }
  });

  test.each([3, 5.5])("keeps the tread and grips together across unequal transition radii at %s m rise", (rise) => {
    const params = {
      width: 0.6, rise, handrail: 1, incline: 40, railOffset: 0.1,
      plate: 0.03, landing: 1, mass: 7500, railDiameter: 0.08,
      build: { pitch: 0.35, turn: 0.4 },
      transition: { level: 3, lowerRadius: 0.9, upperRadius: 1.2 },
    };
    const { transition: { level, lowerRadius, upperRadius }, build: { pitch, turn } } = params;
    const angle = params.incline * Math.PI / 180;
    const sin = Math.sin(angle);
    const drop = 1 - Math.cos(angle);
    const climb = (rise - (lowerRadius + upperRadius) * drop) / sin;
    const levelRun = level * pitch;
    const flat = levelRun - pitch / 2;
    const top = 2 * flat + (lowerRadius + upperRadius) * angle + climb;
    const end = 2 * levelRun + (lowerRadius + upperRadius) * sin + climb * Math.cos(angle);
    const model = prepareArchetype(AutoMovieArchetypeEscalator.create(params, 6));
    const fixture = openPartFixture({ escalator: AutoMovieArchetypeEscalator.part(params) });
    try {
      for (const [name, y, z] of [
        ["lowerLanding", 0, -params.landing / 2],
        ["upperLanding", rise, end + params.landing / 2],
      ] as const) {
        const at = model.site(name);
        assertTriple([at.x, at.y, at.z], [0, y, z], name + " on model");
        assertTriple(fixture.port("escalator", name).at, [0, y, z], name + " on part");
      }
      const check = (run: number, y: number, z: number) => {
        for (const [name, x, lift] of [
          ["step0", 0, 0], ["leftGrip0", 0.4, 1], ["rightGrip0", -0.4, 1],
        ] as const) {
          const at = model.site(name, { run: [run] });
          const port = fixture.port("escalator", name, { run });
          assertTriple([at.x, at.y, at.z], [x, y + lift, z], name + " on model");
          assertTriple(port.at, [x, y + lift, z], name + " on part");
          if (name === "step0") assertTriple(port.out, [0, 1, 0], "level tread");
        }
      };
      for (const [name, run, y, z] of [
        ["lowerCurve", flat, 0, levelRun],
        ["inclineFoot", flat + lowerRadius * angle, lowerRadius * drop, levelRun + lowerRadius * sin],
        ["inclineHead", top - flat - upperRadius * angle, rise - upperRadius * drop, end - levelRun - upperRadius * sin],
        ["upperCurve", top - flat, rise, end - levelRun],
      ] as const) {
        const at = model.site(name);
        assertTriple([at.x, at.y, at.z], [0, y, z], name + " on model");
        assertTriple(fixture.port("escalator", name).at, [0, y, z], name + " on part");
        check(run, y, z);
      }
      const ref = { target: "part-model", id: "escalator" } as const;
      const part = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
      const { parts } = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const rig = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "statedRig" }));
      const channel = rig?.channels?.find(({ id }) => id.endsWith("run"));
      assert.ok(channel);
      // Follow each return from its comb through the outside of the turn to the underside.
      // The course travels along chords of at most 7.5 degrees. Include each end,
      // the midpoint of every chord and the precise crossing of the plate underside.
      const stations = Array.from({ length: 25 }, (_, i) => {
        const theta = i * Math.PI / 24;
        return { theta, offset: turn * Math.sin(theta), below: turn * (1 - Math.cos(theta)) };
      });
      const sweep = [stations[0]!];
      for (let i = 1; i < stations.length; ++i) {
        const a = stations[i - 1]!;
        const b = stations[i]!;
        const between = (t: number) => ({
          theta: a.theta + t * (b.theta - a.theta),
          offset: a.offset + t * (b.offset - a.offset),
          below: a.below + t * (b.below - a.below),
        });
        if (a.below < params.plate && b.below > params.plate)
          sweep.push(between((params.plate - a.below) / (b.below - a.below)));
        sweep.push(between(0.5), b);
      }
      for (const { theta, offset, below } of sweep) {
        check(top + turn * theta, rise - below, end - pitch / 2 + offset);
        check(-turn * theta, -below, pitch / 2 - offset);
      }
      for (const [reader, solids, control, label] of [
        [model.reader, model.model.parts, "run", "step"], [part, parts, channel.id, "plate"],
      ] as const) {
        const tread = solids.find(({ id }) => id.includes(label)
          && Math.abs(archetypeExtent(reader, "z", [id]).low) < PLACED
          && Math.abs(archetypeExtent(reader, "y", [id]).high) < PLACED);
        assert.ok(tread, "first tread at the lower comb");
        for (const [side, start, floor] of [[-1, 0, 0], [1, top, rise]] as const) {
          // On each half-circle the level tread drops monotonically. Once its highest
          // point is below the plate it clears the comb for the rest of the turn.
          for (const { theta, below, offset } of sweep) {
            const state = { [control]: [start + side * turn * theta] };
            const high = archetypeExtent(reader, "y", [tread.id], state).high;
            const edge = archetypeExtent(reader, "z", [tread.id], state);
            const inset = side === 1 ? edge.high - end : -edge.low;
            assert.ok(Math.abs(inset - offset) < PLACED, `comb inset ${inset}`);
            assert.ok(Math.abs(floor - high - below) < PLACED, `tread top ${high}`);
            if (below >= params.plate - PLACED) assert.ok(high <= floor - params.plate + PLACED);
          }
        }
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
        const flat: number = (level - 0.5) * pitch;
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
            assert.ok(Math.abs(xyz[2] - (z + pitch / 2)) < PLACED, `${k} along`);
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

  test("honours plate, landing, railDiameter, colors and curved structure on the shared course", (): void => {
    const colors = {
      landings: "#445566",
      steps: "#778899",
      skirts: "#334433",
      panels: "#aabbcc",
      rails: "#112233",
    } as const;
    const part = AutoMovieArchetypeEscalator.part({
      rise: 3.6,
      width: 1.0,
      handrail: 1.05,
      incline: 30,
      plate: 0.08,
      landing: 1.4,
      railOffset: 0.12,
      railDiameter: 0.1,
      colors,
      transition: { level: 2, lowerRadius: 1.0, upperRadius: 1.0 },
    });
    const fixture = openPartFixture({ escalator: part });
    try {
      const lower = fixture.port("escalator", "lowerLanding");
      assert.ok(Math.abs(lower.at[2] - -0.7) < PLACED, `lowerLanding z: ${lower.at}`);
      const upper = fixture.port("escalator", "upperLanding");
      assert.ok(Math.abs(upper.at[1] - 3.6) < PLACED, `upperLanding y: ${upper.at}`);
      const leftRail = fixture.port("escalator", "leftHandrail");
      assert.ok(Math.abs(leftRail.at[0] - 0.62) < PLACED, `leftHandrail x: ${leftRail.at}`);
      assert.ok(Math.abs(leftRail.at[1] - 1.05) < PLACED, `leftHandrail y: ${leftRail.at}`);
      const extent = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "escalator" },
          { type: "restExtent" },
        ),
      );
      // Handrail top reaches rise + handrail + railDiameter / 2 = 3.6 + 1.05 + 0.05 = 4.70 m.
      assert.ok(Math.abs(extent.max.y - 4.7) < 0.005, `max y: ${extent.max.y}`);
      // Lower landing spans z = -1.4 m back from the comb.
      assert.ok(Math.abs(extent.min.z - -1.4) < 0.005, `min z: ${extent.min.z}`);
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "escalator" },
          { type: "scene" },
        ),
      );
      const sceneColors = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
      for (const hex of Object.values(colors)) assert.ok(sceneColors.has(hex), `missing color ${hex}`);
    } finally {
      fixture.close();
    }
  });
});
