import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWindowCovering } from "./AutoMovieArchetypeWindowCovering";

test("gathers the rings of a curtain evenly as its leading hems draw apart", (): void =>
  readPart(AutoMovieArchetypeWindowCovering.part({ kind: "curtain" }), (rod) => {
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
  readPart(AutoMovieArchetypeWindowCovering.part({ kind: "curtain", spacings: 4 }), (rod) => {
    // Five hooks, a draw edge and a foot on either side, and the wand.
    assert.equal(rod.sites().length, 15);
    rod.shifts("leftHook1", { track: 0.4 }, [0.3, 0, 0]);
  }));

test("hangs the cloth of a curtain from evenly spaced eyelets and drapes when cloth is stated", (): void => {
  readPart(AutoMovieArchetypeWindowCovering.part({ kind: "curtainPanel" }), (cloth) => {
    cloth.spans([-0.45, -2, -0.0005], [0.45, 0, 0.0005]);
    // 1.8 square metres of 250 g each.
    assert.ok(Math.abs(cloth.weigh().mass - 0.45) <= 1e-9);
    cloth.stands("heading", [0, 0, 0], [0, 1, 0]);
    cloth.stands("lowerHem", [0, -2, 0], [0, -1, 0]);
    cloth.stands("leftCorner", [0.45, -2, 0], [0, -1, 0]);
    cloth.stands("rightCorner", [-0.45, -2, 0], [0, -1, 0]);
    for (let eyelet = 0; eyelet <= 10; ++eyelet)
      cloth.stands(`eyelet${eyelet}`, [0.45 - 0.09 * eyelet, 0, 0], [0, 1, 0]);
  });

  const fabric = { bending: 1.5e-5, warp: 400, weft: 320, shear: 25, damping: 0.02 } as const;
  const draped = AutoMovieArchetypeWindowCovering.part({
    kind: "curtainPanel",
    width: 1.1,
    length: 2.2,
    thickness: 0.002,
    arealMass: 0.3,
    spacings: 4,
    cloth: { fabric, source: "KES-FB curtain cloth measurement" },
  });
  const assembled = AutoMovieGeometryModel.assemblePart({ id: "draped-panel", root: { part: draped } });
  assert.ok(assembled.success, JSON.stringify(assembled.success ? null : assembled.errors));
  const yields = Object.values(assembled.value.model.yields);
  assert.equal(yields.length, 1);
  const sheet = yields[0]!;
  assert.equal(sheet.type, "sheet");
  assert.equal(sheet.along, "y");
  assert.equal(sheet.fabric.bending, 1.5e-5);
  assert.ok(sheet.held.length >= 1);
  assert.ok(Math.abs(assembled.value.model.properties!.mass - 1.1 * 2.2 * 0.3) <= 1e-9);
});

test("honours custom curtain fittings, mass, stackPitch, blind build and drawing overrides", (): void => {
  const customCurtain = AutoMovieArchetypeWindowCovering.part({
    kind: "curtain",
    mass: 3.2,
    mountHeight: 2.4,
    drop: 2.1,
    drawTravel: 0.5,
    fittings: { ring: 1.2, finial: 1.4 },
    drawings: {
      "body-rod": {
        type: "revolve",
        profile: [
          { x: 0.012, y: 0 },
          { x: 0.0125, y: 1.0 },
          { x: 0.012, y: 2.0 },
        ],
      },
    },
  });
  readPart(customCurtain, (rod) => {
    assert.ok(Math.abs(rod.weigh().mass - 3.2) <= 1e-9);
    // hook = 2.4 - (2 * 1.2 - 0.5) * 0.025 = 2.3525.
    rod.stands("leftHook0", [0.04, 2.3525, 0], [0, -1, 0]);
    rod.refuses({ track: 0.501 });
  });
  assertPartDetail(customCurtain, { ports: ["leftHook0", "wand"], label: "curtain-custom" });

  const customBlind = AutoMovieArchetypeWindowCovering.part({
    kind: "blinds",
    mass: 4.1,
    slatCount: 6,
    stackPitch: 0.008,
    build: { inset: 0.5, ladder: 0.35 },
    drawings: {
      "body-headRail": { type: "bevel", width: 1.2, height: 0.04, depth: 0.05, inset: 0.002 },
    },
  });
  readPart(customBlind, (blind) => {
    assert.ok(Math.abs(blind.weigh().mass - 4.1) <= 1e-9);
    const rise = 1.14 / 7 - 0.008;
    assert.ok(Math.abs(blind.follows("slatLift0", "lift", 0.2) - Math.max(0, 0.2 - rise)) <= 1e-9);
  });
  assertPartDetail(customBlind, { ports: ["bottomBar", "liftCord"], label: "blind-custom" });
});

test("picks up the slats of a blind one after another, the lowest first", (): void =>
  readPart(AutoMovieArchetypeWindowCovering.part({ kind: "blinds" }), (blind) => {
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
  readPart(AutoMovieArchetypeWindowCovering.part({ kind: "blinds", slatCount: 6 }), (blind) => {
    for (const tilt of [-75, 0, 75])
      for (let slat = 0; slat < 6; ++slat)
        assert.ok(Math.abs(blind.follows(`slat${slat}`, "slatTilt", tilt) - tilt) <= 1e-9);
    blind.refuses({ slatTilt: 75.1 }, { slatTilt: -75.1 });
  }));

test("refuses a blind too short for the stack of its slats", (): void =>
  refusePart(AutoMovieArchetypeWindowCovering.part({ kind: "blinds", drop: 0.1 }), /range/i));

test("routes live lift and ladder cord lines between the blind's moving members", (): void => {
  const fixture: IPartFixture = openPartFixture({ blind: AutoMovieArchetypeWindowCovering.part({ kind: "blinds" }) });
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
