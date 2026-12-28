import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWindowCovering as Covering } from "./AutoMovieArchetypeWindowCovering";

test("gathers the rings of a curtain evenly as its leading hems draw apart", (): void =>
  readPart(Covering.part({ kind: "curtain" }), (rod) => {
    assert.ok(Math.abs(rod.weigh().mass - 2) <= 1e-9);
    // The rings hang one and a half rod diameters under the axis of the rod.
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      rod.stands(`${side}DrawEdge`, [0, 1.1625, 0], [-sign, 0, 0]);
      rod.stands(`${side}HemFoot`, [0.04 * sign, 0.1625, 0], [0, -1, 0]);
      rod.shifts(`${side}HemFoot`, { track: 0.62 }, [0.62 * sign, 0, 0]);
      for (const [ring, out] of [
        [0, 0.04],
        [5, 0.49],
        [10, 0.94],
      ] as const) {
        rod.stands(`${side}Hook${ring}`, [out * sign, 2.1625, 0], [0, -1, 0]);
        rod.shifts(`${side}Hook${ring}`, { track: 0.62 }, [0.62 * (1 - ring / 10) * sign, 0, 0]);
      }
    }
    rod.stands("wand", [0.02, 1.7125, 0.006], [0, 0, 1]);
    rod.shifts("wand", { track: 0.62 }, [0.62, 0, 0]);
    rod.refuses({ track: 0.621 }, { track: -0.001 });
    rod.rejectsDrive({ trackRight: 0.1 });
  }));

test("hangs a curtain on as many rings as its spacings ask for", (): void =>
  readPart(Covering.part({ kind: "curtain", spacings: 4 }), (rod) => {
    // Five hooks, a draw edge and a foot on either side, and the wand.
    assert.equal(rod.sites().length, 15);
    rod.shifts("leftHook1", { track: 0.4 }, [0.3, 0, 0]);
  }));

test("hangs the cloth of a curtain from evenly spaced eyelets", (): void =>
  readPart(Covering.part({ kind: "curtainPanel" }), (cloth) => {
    cloth.spans([-0.45, -2, -0.0005], [0.45, 0, 0.0005]);
    // 1.8 square metres of 250 g each.
    assert.ok(Math.abs(cloth.weigh().mass - 0.45) <= 1e-9);
    cloth.stands("heading", [0, 0, 0], [0, 1, 0]);
    cloth.stands("lowerHem", [0, -2, 0], [0, -1, 0]);
    cloth.stands("leftCorner", [0.45, -2, 0], [0, -1, 0]);
    cloth.stands("rightCorner", [-0.45, -2, 0], [0, -1, 0]);
    for (let eyelet = 0; eyelet <= 10; ++eyelet)
      cloth.stands(`eyelet${eyelet}`, [0.45 - 0.09 * eyelet, 0, 0], [0, 1, 0]);
  }));

test("picks up the slats of a blind one after another, the lowest first", (): void =>
  readPart(Covering.part({ kind: "blinds" }), (blind) => {
    assert.ok(Math.abs(blind.weigh().mass - 3) <= 1e-9);
    blind.stands("bottomBar", [0, 1.01, 0.025], [0, 0, 1]);
    blind.stands("liftCord", [-0.56, 1.44, 0.0375], [0, 0, 1]);
    blind.stands("tiltWand", [0.56, 1.76, 0.0375], [0, 0, 1]);
    // Twenty-six steps share 1.14 m, and each raised slat takes up 5 mm of its own.
    const rise = 1.14 / 26 - 0.005;
    for (const lift of [0, 0.03, 0.5, 1.01])
      for (const slat of [0, 1, 12, 24])
        assert.ok(
          Math.abs(
            blind.follows(`slatLift${slat}`, "lift", lift) - Math.max(0, lift - (slat + 1) * rise),
          ) <= 1e-9,
          `slat ${slat} with the bar ${lift} up`,
        );
    blind.shifts("bottomBar", { lift: 1.01 }, [0, 1.01, 0]);
    blind.shifts("liftCord", { lift: 1.01 }, [0, -1.01, 0]);
    blind.refuses({ lift: 1.0101 }, { lift: -0.001 });
    blind.rejectsDrive({ cordPull: 0.1 });
  }));

test("tilts every slat of a blind with its wand", (): void =>
  readPart(Covering.part({ kind: "blinds", slatCount: 6 }), (blind) => {
    for (const tilt of [-75, 0, 75])
      for (let slat = 0; slat < 6; ++slat)
        assert.ok(Math.abs(blind.follows(`slat${slat}`, "slatTilt", tilt) - tilt) <= 1e-9);
    blind.refuses({ slatTilt: 75.1 }, { slatTilt: -75.1 });
  }));

test("refuses a blind too short for the stack of its slats", (): void =>
  refusePart(Covering.part({ kind: "blinds", drop: 0.1 }), /range/i));

test("routes live lift and ladder cord lines between the blind's moving members", (): void => {
  const fixture: IPartFixture = openPartFixture({ blind: Covering.part({ kind: "blinds" }) });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "blind" },
        { type: "scene" },
      ),
    );
    for (const id of [
      "liftCord",
      "ladderLeftFront",
      "ladderLeftBack",
      "ladderRightFront",
      "ladderRightBack",
    ])
      assert.ok(scene.parts.some((p) => p.id === id), `missing live line ${id}`);
  } finally {
    fixture.close();
  }
});
