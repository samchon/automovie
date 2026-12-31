import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWheelModule } from "./AutoMovieArchetypeWheelModule";

function materials(fixture: IPartFixture, id: string) {
  const ref = { type: "reference", target: "part-model", id } as const;
  const solids = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "solids" }));
  return new Set(Object.values(solids).flat().map((solid) => solid.material));
}

function bands(part: IAutoMoviePart) {
  return requireArchetypeFixture(
    AutoMovieGeometryModel.assemblePart({ id: "wheel", root: AutoMovieArchetypePart.use(part) }),
  ).bands;
}

function geometry(fixture: IPartFixture, id: string) {
  return requireArchetypeFixture(fixture.compiler.parts.appearance(id)).parts.map((part) => part.geometry);
}

const cut = { type: "bevel", width: 0.12, height: 0.02, depth: 0.12, inset: 0.003 } as const;

test("the hub carries its pilot beyond the flange and weighs all three pieces", () => {
  const dimensions = {
    carrierWidth: 0.32, carrierHeight: 0.04, carrierDepth: 0.25,
    flangeRadius: 0.09, flangeThickness: 0.035, pilotRadius: 0.017, pilotLength: 0.03,
    densityKgPerM3: 2700, material: "aluminium",
  };
  const fixture = openPartFixture({
    hub: { part: AutoMovieArchetypeWheelModule.hub(dimensions), detail: "high" },
    cut: { part: AutoMovieArchetypeWheelModule.hub({ ...dimensions, flangeDrawing: cut }), detail: "high" },
  });
  try {
    const volume = 0.32 * 0.04 * 0.25 + Math.PI * (0.09 ** 2 * 0.035 + 0.017 ** 2 * 0.03);
    assertRoundMass(fixture.weigh("hub").mass, 2700 * volume);
    assert.deepEqual(materials(fixture, "hub"), new Set(["aluminium"]));
    assertTriple(fixture.port("hub", "mount").at, [0, 0.055, 0], "flange");
    assertTriple(fixture.port("hub", "fastenerMount", { spin: 90 }).at, [0, 0.085, 0], "pilot");
    assert.notDeepEqual(geometry(fixture, "cut"), geometry(fixture, "hub"));
    assert.deepEqual(fixture.weigh("cut"), fixture.weigh("hub"));
  } finally {
    fixture.close();
  }
});

test("the tyre keeps a measured weight while the mounted wheel takes the remaining budget", () => {
  const tyre = AutoMovieArchetypeWheelModule.tyre({ material: "cork", weight: { type: "measured", kg: 4.8 } });
  const wheel = AutoMovieArchetypeWheelModule.tyre({ weight: { type: "allocated" }, drawing: cut });
  const fixture = openPartFixture({
    tyre,
    plain: AutoMovieArchetypeWheelModule.compose({ wheel, wheelDetail: "low", totalKg: 34 }),
    detailed: AutoMovieArchetypeWheelModule.compose({ wheel, wheelDetail: "high", totalKg: 34 }),
    heavier: AutoMovieArchetypeWheelModule.compose({ wheel, wheelDetail: "high", totalKg: 41 }),
  });
  try {
    assertNear(fixture.weigh("tyre").mass, 4.8, "measured tyre");
    assert.deepEqual(materials(fixture, "tyre"), new Set(["cork"]));
    assertNear(fixture.weigh("plain").mass, 34, "hub and wheel");
    assertNear(fixture.weigh("heavier").mass, 41, "increased budget");
    assert.deepEqual(fixture.weigh("plain"), fixture.weigh("detailed"));
    assert.notDeepEqual(geometry(fixture, "plain"), geometry(fixture, "detailed"));
    for (const id of ["plain", "detailed", "heavier"])
      assertTriple(fixture.port(id, "mark").at, [0.3, 0.13, 0], id);
  } finally {
    fixture.close();
  }
});

test("the ring weighs its two annuli and four clear spokes independently of the rim drawing", () => {
  const dimensions = {
    outerRadius: 0.42, innerRadius: 0.38, thickness: 0.05, hubRadius: 0.06,
    boreRadius: 0.023, spokes: 4, spokeSize: 0.025, material: "oak", densityKgPerM3: 750,
  } as const;
  const fixture = openPartFixture({
    rim: { part: AutoMovieArchetypeWheelModule.spokedRing(dimensions), detail: "high" },
    cut: { part: AutoMovieArchetypeWheelModule.spokedRing({ ...dimensions, rimDrawing: cut }), detail: "high" },
  });
  try {
    const annuli = Math.PI * (0.42 ** 2 - 0.38 ** 2 + 0.06 ** 2 - 0.023 ** 2) * 0.05;
    const spokes = 4 * 0.32 * 0.025 ** 2;
    assertRoundMass(fixture.weigh("rim").mass, 750 * (annuli + spokes));
    assert.deepEqual(materials(fixture, "rim"), new Set(["oak"]));
    assertTriple(fixture.port("rim", "mark").at, [0.42, 0.025, 0], "ring");
    assert.notDeepEqual(geometry(fixture, "rim"), geometry(fixture, "cut"));
    assert.deepEqual(fixture.weigh("cut"), fixture.weigh("rim"));
  } finally {
    fixture.close();
  }
});

test("the helm turns about the top of the stated column", () => {
  const fixture = openPartFixture({
    helm: AutoMovieArchetypeWheelModule.helm({ columnHeight: 1.1, columnRadius: 0.03, material: "iron" }),
    rim: AutoMovieArchetypeWheelModule.spokedRing(),
  });
  try {
    assertTriple(fixture.port("helm", "mark").at, [0.35, 1.1, 0.02], "level");
    assertTriple(fixture.port("helm", "mark", { steer: 90 }).at, [0, 1.45, 0.02], "upright");
    assertRoundMass(fixture.weigh("helm").mass - fixture.weigh("rim").mass, 7850 * Math.PI * 0.03 ** 2 * 1.1);
    assert.deepEqual(materials(fixture, "helm"), new Set(["iron", "wood"]));
  } finally {
    fixture.close();
  }
});

test("the caster trail turns with the fork and the shoulders bound the road band", () => {
  const caster = AutoMovieArchetypeWheelModule.caster({
    wheelRadius: 0.075, wheelWidth: 0.04, forkDrop: 0.11, trail: 0.055, material: "cork",
  });
  const road = bands(caster).road!;
  assert.equal(road.material, "cork");
  assertNear(road.interval[0], 0.004, "first shoulder");
  assertNear(road.interval[1], 0.036, "last shoulder");
  const fixture = openPartFixture({ caster });
  try {
    assertTriple(fixture.port("caster", "mark").at, [0, -0.19, -0.055], "straight");
    assertTriple(fixture.port("caster", "mark", { swivel: 90 }).at, [-0.055, -0.19, 0], "turned");
  } finally {
    fixture.close();
  }
});

test("a wider track preserves opposed wheel centres when the axle omits road bands", () => {
  const frame = { track: 1.4, carrierWidth: 2.2, carrierHeight: 0.04, carrierDepth: 0.4 };
  const rolling = AutoMovieArchetypeWheelModule.pairedAxle(frame);
  const free = AutoMovieArchetypeWheelModule.pairedAxle({ ...frame, rolling: false });
  assert.deepEqual(Object.keys(bands(rolling)).sort(), ["leftRoad", "rightRoad"]);
  assert.deepEqual(Object.keys(bands(free)), []);
  const fixture = openPartFixture({ rolling, free, single: AutoMovieArchetypeWheelModule.compose() });
  try {
    for (const id of ["rolling", "free"]) {
      assertTriple(fixture.port(id, "leftMark").at, [0.84, -0.3, 0], "left");
      assertTriple(fixture.port(id, "rightMark").at, [-0.84, 0.3, 0], "right");
      assertTriple(fixture.port(id, "top").at, [0, 0.02, 0], "beam");
      assertNear(fixture.weigh(id).mass - 2 * fixture.weigh("single").mass,
        7850 * 2.2 * 0.04 * 0.4, "bare beam");
    }
  } finally {
    fixture.close();
  }
});
