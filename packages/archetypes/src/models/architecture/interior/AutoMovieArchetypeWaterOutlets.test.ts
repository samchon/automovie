import assert from "node:assert/strict";
import { test } from "vitest";

import { SANITARY_INPUTS } from "../../../executable/cases/internal/SANITARY_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { roundedBox } from "../../../internal/detail-forms/roundedBox";
import { releasing } from "../../../internal/part-templates/mechanism/releasing";
import { partPort } from "../../../internal/part-templates/partPort";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBeerTap } from "./AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeKitchenSink } from "./AutoMovieArchetypeKitchenSink";
import { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";
import { AutoMovieArchetypeShower } from "./AutoMovieArchetypeShower";
import { AutoMovieArchetypeTap } from "./AutoMovieArchetypeTap";
import { AutoMovieArchetypeWashbasin } from "./AutoMovieArchetypeWashbasin";

const stream = { flow: 0.00012, speed: 1.8, falls: 0.24 };

test("keeps the water outlet fixed under partial flow on a bare and a deck-mounted mixer", () => {
  const mixer = AutoMovieArchetypeMixer.compose({ stream, spoutReach: 0.17, outletHeight: 0.13 });
  const deck = { mixer, thickness: 0.06, width: 0.8, depth: 0.5, mixerInset: 0.08, hasStream: true };
  const tap = AutoMovieArchetypeTap.part({ stream, reach: 0.17, outlet: 0.13 });
  const plain = AutoMovieArchetypeMixer.deck(deck);
  const rounded = AutoMovieArchetypeMixer.deck({ ...deck, slabDrawing: roundedBox(0.18) });
  const fixture = openPartFixture({
    mixer, tap, plain: { part: plain, detail: "high" }, rounded: { part: rounded, detail: "high" },
  });
  try {
    const slab = (name: string) => requireArchetypeFixture(fixture.compiler.parts.appearance(name))
      .parts.filter((part) => part.id.includes("slab")).map((part) => part.geometry);
    assert.notDeepEqual(slab("plain"), slab("rounded"));
    assert.deepEqual(fixture.weigh("plain"), fixture.weigh("rounded"));
    for (const id of ["mixer", "tap", "plain", "rounded"]) {
      const scene = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "scene" },
      ));
      const water = (scene.outputs ?? []).filter(({ to }) => to.type === "stream");
      assert.equal(water.length, 1);
      const { factor, to } = water[0]!;
      assert.equal(to.type, "stream");
      assertNear(factor, stream.flow, "full flow");
      assertNear(to.speed, stream.speed, "speed");
      assertNear(to.falls, stream.falls, "fall");
      const at = scene.parts.find(({ id }) => id === to.part)?.transform?.translation;
      assert.ok(at);
      const expected = id === "tap" || id === "mixer" ? [0, 0.13, 0.17] as const : [0, 0.16, 0] as const;
      assertTriple([at.x, at.y, at.z], expected, id);
      for (const pouring of [0, 0.5, 1]) {
        const control = id === "tap" ? "lever" : "tap";
        const port = fixture.port(id, "mouth", { [control]: 40 * pouring, lift: 24 * pouring, pouring });
        assertTriple(port.at, expected, id);
        assertTriple(port.out, [0, -1, 0], id);
      }
    }
  } finally {
    fixture.close();
  }
  assertPartPlay(rounded, [0, 0.5, 1].map((pouring) => ({ pouring, tap: 40 * pouring, lift: 24 * pouring })));
});

test("carries separate streams on both tower outlets during a partial pull", () => {
  const jet = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.001, height: 0.001, depth: 0.001 },
      material: "water", weight: { type: "drawing" },
    },
    ports: { origin: partPort([0, 0, 0], "base") },
  });
  const tower = AutoMovieArchetypeBeerTap.part({
    height: 0.55, headDiameter: 0.1, spacing: 0.18, faucetOut: 0.08, faucetDrop: 0.06,
    faucetLength: 0.1, studRise: 0.13, pull: 32,
  });
  const tap = AutoMovieArchetypePart.assemble({
    base: "tower",
    uses: { tower: AutoMovieArchetypePart.use(tower), left: AutoMovieArchetypePart.use(jet), right: AutoMovieArchetypePart.use(jet) },
    joins: {
      left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tower", "leftMouth"), AutoMovieArchetypePart.ref("left", "origin")),
      right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tower", "rightMouth"), AutoMovieArchetypePart.ref("right", "origin")),
    },
    ports: { left: AutoMovieArchetypePart.ref("left", "origin"), right: AutoMovieArchetypePart.ref("right", "origin") },
    controls: {
      leftPull: AutoMovieArchetypePart.ref("tower", "leftPull"), rightPull: AutoMovieArchetypePart.ref("tower", "rightPull"),
      first: { channel: "first" }, second: { channel: "second" },
    },
    rig: { channels: [releasing("first"), releasing("second")] },
    outputs: [
      { channel: "first", factor: 0.0001, to: { type: "stream", part: "left", speed: 1, falls: 0.2 } },
      { channel: "second", factor: 0.0002, to: { type: "stream", part: "right", speed: 2, falls: 0.3 } },
    ],
  });
  readPart(tap, (part) => {
    for (const state of [
      { leftPull: 16, rightPull: 0, first: 0.5, second: 0 },
      { leftPull: 0, rightPull: 16, first: 0, second: 0.5 },
    ])
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const exit = part.port(side, state);
        assertTriple(exit.at, [sign * 0.09, 0.44, 0.13], side);
        assertTriple(exit.out, [0, -1, 0], side);
      }
  });
});

test("keeps all shower streams evenly spaced as ring fraction and head radius vary separately", () => {
  for (const [ring, headRadius, radius] of [[0.5, 0.06, 0.03], [0.75, 0.06, 0.045], [0.75, 0.08, 0.06]] as const) {
    const shower = AutoMovieArchetypeShower.part({ stream, headRadius, build: { threads: 6, ring } });
    const fixture = openPartFixture({ shower });
    try {
      const scene = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "shower" }, { type: "scene" },
      ));
      const [x, y, z] = fixture.port("shower", "spray", { pouring: 0.5 }).at;
      const angles: number[] = [];
      for (const { factor, to } of scene.outputs ?? []) {
        if (to.type !== "stream") continue;
        const p = scene.parts.find(({ id }) => id === to.part)?.transform?.translation;
        assert.ok(p);
        assertNear(factor, stream.flow / 6, "flow per hole");
        assertNear(p.y, y, "spray plane");
        assertNear(Math.hypot(p.x - x, p.z - z), radius, "hole radius");
        angles.push(Math.atan2(p.z - z, p.x - x));
      }
      assert.equal(angles.length, 6);
      angles.sort((a, b) => a - b);
      for (let i = 1; i < angles.length; i++)
        assertNear(angles[i]! - angles[i - 1]!, Math.PI / 3, "hole spacing");
    } finally {
      fixture.close();
    }
  }
});

test("moves the washbasin and sink fittings only with the depth of their own deck", () => {
  for (const [width, depth, back] of [[0.8, 0.6, 0.05], [0.9, 0.6, 0.05], [0.9, 0.68, 0.07]] as const) {
    const size = {
      width, depth, basinDepth: 0.2, bowlDepth: 0.4, bowlWidth: 0.5, rim: 0.9,
      tapHeight: 0.19, tapReach: 0.16, tapOutlet: 0.1, leverLift: 34, leverTurn: 55,
    };
    for (const [fixture, wall] of [[AutoMovieArchetypeWashbasin.part(size), 0], [AutoMovieArchetypeKitchenSink.part(size), -depth / 2]] as const)
      readPart(fixture, (part) => {
        part.stands("edge", [0, 0.9, wall + depth]);
        part.stands("bowl", [0, 0.9, wall + depth / 2]);
        part.stands("mouth", [0, 1, wall + back + 0.16]);
        part.shifts("mouth", { tap: 27.5, lift: 17 }, [0, 0, 0]);
      });
  }
});

test("puts one optional stream at the measured mouth of each basin through both lever motions", () => {
  const size = {
    source: "specimen" as const, width: 0.8, depth: 0.6, bowlWidth: 0.5, bowlDepth: 0.4,
    basinDepth: 0.2, rim: 0.9, tapHeight: 0.19, tapOutlet: 0.1, tapReach: 0.16,
    leverLift: 34, leverTurn: 55,
  };
  // At 0.54 m the bowl leaves 15 mm to its rear mixer axis, less than the body radius alone.
  const shallowDeck = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeKitchenSink.create({
    ...SANITARY_INPUTS.kitchenSink, ...size, bowlDepth: 0.54,
  }, 6));
  assert.ok(!shallowDeck.success);
  assert.ok(shallowDeck.errors.some(({ reason }) => reason.includes("mixer stands on the worktop")),
    JSON.stringify(shallowDeck.errors));
  for (const wet of [false, true]) {
    const supply = wet ? { stream: { ...stream, color: "#aabbdd" } } : {};
    // The sink is centred on Z. The washbasin starts against the wall at Z = 0.
    for (const [declaration, z] of [
      [AutoMovieArchetypeKitchenSink.create({ ...SANITARY_INPUTS.kitchenSink, ...size, ...supply }, 6), -0.09],
      [AutoMovieArchetypeWashbasin.create({ ...SANITARY_INPUTS.washbasin, ...size, ...supply }, 6), 0.21],
    ] as const) {
      const fixture = prepareArchetype(declaration);
      const scene = requireArchetypeFixture(archetypeFamilyCompiler.model.product(declaration, { type: "scene" }));
      const water = (scene.outputs ?? []).filter(({ to }) => to.type === "stream");
      assert.equal(water.length, wet ? 1 : 0);
      const expected = [0, 1, z] as const;
      for (const tap of [-55, 0, 55])
        for (const lift of [0, 17, 34]) {
          const mouth = fixture.site("mouth", { tap: [tap], lift: [lift] });
          assertTriple([mouth.x, mouth.y, mouth.z], expected, "fixed mouth");
        }
      if (!wet) continue;
      const { channel, factor, to } = water[0]!;
      assert.equal(channel, "pouring");
      assert.equal(to.type, "stream");
      assertNear(factor, stream.flow, "flow");
      assertNear(to.speed, stream.speed, "speed");
      assertNear(to.falls, stream.falls, "fall");
      const origin = scene.parts.find(({ id }) => id === to.part)?.transform?.translation;
      assert.ok(origin);
      assertTriple([origin.x, origin.y, origin.z], expected, "water");
    }
  }
});

test("keeps the spout clear when the rear lip only just clears the body", () => {
  const tap = AutoMovieArchetypeTap.create({ ...AutoMovieArchetypeTap.REFERENCE, source: "specimen", height: 0.15, outlet: 0.07, reach: 0.031 });
  const mixer = prepareArchetype(tap);
  const mouth = mixer.site("mouth");
  assertNear(mouth.z, 0.031, "reach");
  assertNear(mouth.z - 0.01 - 0.02, 0.001, "lip clearance");
});

test("keeps the two basin levers independent of their fixed wet outlets", () => {
  for (const [tap, lift] of [[32, 15], [55, 26]] as const) {
    const options = { stream, leverTurn: tap, leverLift: lift };
    for (const fixture of [AutoMovieArchetypeKitchenSink.part(options), AutoMovieArchetypeWashbasin.part(options)])
      readPart(fixture, (part) => {
        const start = part.port("leverGrip").at;
        for (const sign of [-1, 1]) {
          const state = { tap: sign * tap, lift, pouring: 0.5 };
          part.shifts("mouth", state, [0, 0, 0]);
          const [x, y] = part.port("leverGrip", state).at;
          assert.ok((x - start[0]) * sign > 0 && y > start[1]);
        }
        part.refuses({ tap: tap + 0.01 }, { tap: -tap - 0.01 }, { lift: lift + 0.01 });
      });
  }
});

test("rejects malformed shower counts only when a stream is installed", () => {
  for (const threads of [0, 1.5, -1]) {
    readPart(AutoMovieArchetypeShower.part({ build: { threads } }), (part) => part.omits("pouring"));
    refusePart(AutoMovieArchetypeShower.part({ stream, build: { threads } }), /threads|count/);
  }
});
