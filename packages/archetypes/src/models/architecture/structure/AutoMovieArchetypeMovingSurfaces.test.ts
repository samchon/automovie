import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeDrawbridge } from "./AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeLadder } from "./AutoMovieArchetypeLadder";
import { AutoMovieArchetypeRamp } from "./AutoMovieArchetypeRamp";
import { AutoMovieArchetypeRoundabout } from "./AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSwing } from "./AutoMovieArchetypeSwing";

test("carries the drawbridge toe and both corners about the pin while the heel stays fixed", () => {
  readPart(AutoMovieArchetypeDrawbridge.part({
    length: 4.6, width: 2.2, beam: 0.2, beamDepth: 0.24, plank: 0.06, pin: 0.25, raise: 70,
    build: { planks: 13, joint: 0.006 },
  }), (part) => {
    for (const leaf of [0, 35, 70]) {
      const angle = leaf * Math.PI / 180;
      const y = 4.475 * Math.sin(angle) + 0.125 * (Math.cos(angle) - 1);
      const z = 4.475 * Math.cos(angle) + 0.125 * (1 - Math.sin(angle));
      for (const [name, x] of [["leftCorner", 1], ["toe", 0], ["rightCorner", -1]] as const)
        assertTriple(part.port(name, { leaf }).at, [x, y, z], name);
      part.shifts("heel", { leaf }, [0, 0, 0]);
    }
  });
});

test("keeps both chain grips aligned when the seat clearance changes", () => {
  for (const clearance of [0.45, 0.55])
    readPart(AutoMovieArchetypeSwing.part({
      pivot: 2.8, clearance, seatWidth: 0.6, seatDepth: 0.3, thickness: 0.045,
      chainDiameter: 0.012, grip: 0.65, gripLength: 0.24, sideAllowance: 0.4,
      postDiameter: 0.12, beamDiameter: 0.14, mass: 130, seatMass: 9,
    }), (part) => {
      const drop = 2.8 - clearance;
      const length = drop - 0.65;
      for (const swing of [-90, -30, 0, 30, 90]) {
        const angle = swing * Math.PI / 180;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const seat = part.port("seat", { swing });
        assertTriple(seat.at, [0, 2.8 - drop * c - 0.15 * s, -drop * s + 0.15 * c], "seat edge");
        assertTriple(seat.out, [0, c, s], "seat normal");
        assertTriple(seat.along, [1, 0, 0], "seat width");
        for (const [name, x] of [["leftChain", 0.3], ["rightChain", -0.3]] as const) {
          const grip = part.port(name, { swing });
          assertTriple(grip.at, [x, 2.8 - length * c, -length * s], name);
          assertTriple(grip.along, [0, c, s], "chain");
          assertTriple(grip.out, [0, s, -c], "grip");
        }
      }
    });
});

test("turns every roundabout grip radially with different bar counts", () => {
  for (const bars of [4, 6])
    readPart(AutoMovieArchetypeRoundabout.part({
      radius: 1.25, inboard: 0.18, height: 0.28, deck: 0.08, bars, barHeight: 0.75,
      barDiameter: 0.044, gripLength: 0.26, mass: 340, discMass: 250,
    }), (part) => {
      assert.equal(part.sites().filter((id) => /^bar\d+$/.test(id)).length, bars);
      for (let i = 0; i < bars; i++) {
        const a = part.port(`bar${i}`).at;
        const b = part.port(`bar${i}`, { disc: 45 });
        assertTriple(b.at, [(a[0] + a[2]) / Math.SQRT2, 0.9, (a[2] - a[0]) / Math.SQRT2], "turn");
        assertTriple(b.out, [b.at[0] / 1.07, 0, b.at[2] / 1.07], "radial grip");
        // A complete turn in either direction must return the same post and foot.
        for (const disc of [-315, 45, 405]) {
          const grip = part.port(`bar${i}`, { disc });
          const foot = part.port(`foot${i}`, { disc });
          assertTriple(grip.at, b.at, "same grip after a turn");
          assertTriple(grip.along, [0, 1, 0], "upright grip");
          assertTriple(foot.at, [b.at[0], 0.28, b.at[2]], "foot directly below grip");
          assertTriple(foot.out, [0, 1, 0], "deck normal");
        }
      }
    });
});

test("keeps the end rungs between both rails on a fixed or leaning ladder", () => {
  for (const kind of ["fixed", "leaning"] as const)
    readPart(AutoMovieArchetypeLadder.part({ kind, rungs: 7, spacing: 0.28, width: 0.46, rungDiameter: 0.03, mass: 9 }), (part) => {
      const left = part.port("leftRail").at;
      const right = part.port("rightRail").at;
      assertNear(left[0] - right[0], 0.49, "rail spacing");
      for (const n of [1, 7]) {
        const rung = part.port(`rung${n}`).at;
        assertNear(rung[0], 0, "centred between rails");
        assertNear(Math.hypot(rung[1], rung[2]), 0.28 * n, "station");
        assertNear(rung[2], kind === "fixed" ? 0 : -0.07 * n, "lean");
      }
    });
});

test("sets the sloping handrails over both ends of the longer ramp", () => {
  readPart(AutoMovieArchetypeRamp.part({ width: 1.2, slope: 1 / 12, rise: 0.72, railHeight: 0.91, railDiameter: 0.04, mass: 360 }), (part) => {
    const slope = part.port("slope");
    assertTriple(slope.at, [0, 0.36, 4.32], "midway");
    for (const name of ["leftHandrail", "rightHandrail"]) {
      const rail = part.port(name);
      assertNear(Math.abs(rail.at[0]), 0.62, "clear width");
      for (const z of [0, 8.64]) {
        const y = rail.at[1] + (z - rail.at[2]) * rail.along[1] / rail.along[2];
        assertNear(y + 0.02 / slope.out[1] - z / 12, 0.91, "handrail height");
      }
    }
  });
});

test("leaves half a joint at each end of the bridge and carries every plank round the pin", () => {
  const size = { length: 4.25, width: 2.2, plank: 0.06, beam: 0.2, beamDepth: 0.24, pin: 0.25, raise: 70 };
  for (const planks of [1, 8, 13]) {
    const params = { ...size, build: { planks, joint: 0.008 } };
    const classic = prepareArchetype(AutoMovieArchetypeDrawbridge.create(params));
    const fixture = openPartFixture({
      bridge: AutoMovieArchetypeDrawbridge.part(params),
      closed: AutoMovieArchetypeDrawbridge.part({ ...size, build: { planks, joint: 0 } }),
    });
    try {
      const ref = { target: "part-model", id: "bridge" } as const;
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, {
        tables: ["extent", "pose"], sites: [],
      }));
      const leaf = reader.joints.find(({ id }) => id.endsWith("leaf"));
      assert.ok(leaf);
      const parts = requireArchetypeFixture(reader.read({ type: "pose", state: {} })).parts;
      const boards = parts.filter(({ id }) => id.includes("plank"))
        .map(({ id }) => ({ id, ...archetypeExtent(reader, "z", [id]) }))
        .sort((a, b) => a.low - b.low);
      assert.equal(boards.length, planks);
      assertNear(boards[0]!.low, 0.254, "first board clears the pin");
      assertNear(boards.at(-1)!.high, 4.246, "last board stops short of the toe");
      for (const [i, board] of boards.entries()) {
        if (i) assertNear(board.low - boards[i - 1]!.high, 0.008, "gap between neighbours");
        for (const angle of [0, 35, 70]) {
          const sample = archetypeExtent(reader, "y", [board.id], { [leaf.id]: [angle] });
          const expected = archetypeExtent(classic.reader, "y", [`plank-${i}`], { leaf: [angle] });
          assertNear(sample.low, expected.low, "lower edge at lift");
          assertNear(sample.high, expected.high, "upper edge at lift");
        }
      }
      assertNear(fixture.weigh("closed").mass - fixture.weigh("bridge").mass,
        planks * 0.008 * 2.2 * 0.06 * 750, "mass of oak removed by the joints");
    } finally {
      fixture.close();
    }
  }
  for (const planks of [0, 1.5, -1])
    refusePart(AutoMovieArchetypeDrawbridge.part({ ...size, build: { planks } }), /planks|count/);
});
