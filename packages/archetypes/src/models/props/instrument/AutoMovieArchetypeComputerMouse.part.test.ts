import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeComputerMouse } from "./AutoMovieArchetypeComputerMouse";

test("ends the inclined plates at the front section for either drop", () => {
  const { plates } = AutoMovieArchetypeComputerMouse.BUILD;
  const mice = {
    standard: AutoMovieArchetypeComputerMouse.part(),
    shallow: AutoMovieArchetypeComputerMouse.part({
      length: 0.12,
      build: { plates: { ...plates, front: { ...plates.front, height: 0.58 } } },
    }),
  };
  assertPartDualDetail(mice);
  readObjects(mice, ({ extent }) => {
    assert.ok(Math.abs(extent("standard").max.z - 0.0539) < 1e-8);
    assert.ok(Math.abs(extent("shallow").max.z - 0.0588) < 1e-8);
  });
});

test("clicks one mouse button and leaves the other one", () =>
  readObjects({ mouse: AutoMovieArchetypeComputerMouse.part() }, ({ site, weigh, extent }) => {
    const { mass } = weigh("mouse");
    assert.ok(Math.abs(mass - 0.09) <= 1e-9, `${mass} kg`);
    const { min, max } = extent("mouse");
    // The plates of the low form end a hundredth of the length before the nose.
    assertTriple(
      [max.x - min.x, max.y - min.y, max.z - min.z],
      [0.064, 0.036, 0.11],
      "size",
      1.2e-3,
    );
    // Under the finger the plate's top has 0.62 of the height, over a gap of one click.
    const [x, y, z] = [0.01536, 0.02332, 0.0396];
    const clicked = { leftButton: 0.001 };
    assertTriple(site("mouse", "leftButtonPush").at, [x, y, z], "left at rest");
    assertTriple(site("mouse", "leftButtonPush", clicked).at, [x, y - 0.001, z], "left clicked");
    assertTriple(site("mouse", "rightButtonPush", clicked).at, [-x, y, z], "right stays");
  }));

test("rolls the mouse wheel forward about its axle", () =>
  readObjects({ mouse: AutoMovieArchetypeComputerMouse.part() }, ({ site }) => {
    // The axle stands three quarters of the wheel's 12 mm below the plates.
    const [y, z] = [0.01828, 0.0275];
    assertTriple(site("mouse", "scrollWheelGrip").at, [0, y + 0.012, z], "rim at rest");
    const rolled = site("mouse", "scrollWheelGrip", { scrollWheel: 90 });
    assertTriple(rolled.at, [0, y, z + 0.012], "rim rolled");
    assertTriple(rolled.out, [0, 0, 1], "rim looks to the front");
    for (const [name, at, out] of [
      ["grip", [0, 0.018, -0.011], [0, 1, 0]],
      ["palmRest", [0, 0.036, -0.0165], [0, 1, 0]],
      ["baseSlide", [0, 0, 0], [0, -1, 0]],
    ] as const) {
      const read = site("mouse", name, { scrollWheel: 90 });
      assertTriple(read.at, at, `${name} place`);
      assertTriple(read.out, out, `${name} way`);
    }
  }));

test("lays the mousepad flat under a mouse", () =>
  assertObjectPart(AutoMovieArchetypeComputerMouse.part({ kind: "mousepad" }), {
    kg: 0.12,
    size: [0.25, 0.004, 0.21],
  }));

test("weighs an author's own mousepad by its cloth and foam", () =>
  readObjects(
    { pad: AutoMovieArchetypeComputerMouse.part({ kind: "mousepad", padWidth: 0.3, padDepth: 0.25, padThickness: 0.003 }) },
    ({ weigh, site }) => {
      // 0.225 litres at 570 kg/m3.
      const { mass } = weigh("pad");
      assert.ok(Math.abs(mass - 0.12825) <= 1e-9, `${mass} kg`);
      assertTriple(site("pad", "padTop").at, [0, 0.003, 0], "face");
    },
  ));

test("keeps contact materials when sites and controls have the same names", () => {
  const part = AutoMovieArchetypeComputerMouse.part();
  const result = AutoMovieGeometryModel.assemblePart({ id: "mouse", root: { part } });
  assert.ok(result.success, JSON.stringify(result.success ? null : result.errors));
  const sites = result.value.statedRig?.sites ?? [];
  for (const [name, material] of [
    ["leftButtonPush", "plastic"],
    ["rightButtonPush", "plastic"],
    ["scrollWheelGrip", "rubber"],
  ] as const) {
    assert.ok(part.controls?.[name]);
    assert.equal(sites.find(({ id }) => id === name)?.material, material);
  }
});

test("a level pair of mouse buttons takes a longer click without moving the wheel", () => {
  const { plates } = AutoMovieArchetypeComputerMouse.BUILD;
  const size = {
    width: 0.07, height: 0.04, length: 0.12, clickTravel: 0.0015,
    build: { plates: { ...plates, front: { ...plates.front, height: 0.75 } } },
  };
  const params = { kind: "mouse", ...AutoMovieArchetypeComputerMouse.REFERENCE.mouse, ...size, mass: 0.13 } as const;
  const model = prepareArchetype(AutoMovieArchetypeComputerMouse.create(params));
  const changed = AutoMovieArchetypeComputerMouse.part({ ...size, kg: 0.13 });
  const heavy = AutoMovieArchetypeComputerMouse.part({ ...size, kg: 0.15 });
  const short = AutoMovieArchetypeComputerMouse.part({ ...size, kg: 0.13, clickTravel: 0.001 });
  const point = model.site("leftButtonPush");
  // A 30 mm deck, a 1.5 mm air gap and a 4.8 mm key.
  assertTriple([point.x, point.y, point.z], [0.0168, 0.0363, 0.0432], "button");
  const wide = AutoMovieArchetypeComputerMouse.part({ ...size, width: 0.08, kg: 0.13 });
  const tall = AutoMovieArchetypeComputerMouse.part({ ...size, height: 0.05, kg: 0.13 });
  const long = AutoMovieArchetypeComputerMouse.part({ ...size, length: 0.14, kg: 0.13 });
  const slope = AutoMovieArchetypeComputerMouse.part({ ...size, build: { plates }, kg: 0.13 });
  const smallWheel = AutoMovieArchetypeComputerMouse.part({ ...size, wheelRadius: 0.01, kg: 0.13 });
  const thickWheel = AutoMovieArchetypeComputerMouse.part({ ...size, wheelWidth: 0.009, kg: 0.13 });
  readPartPieces(thickWheel, (extent) => {
    assertNear(extent("wheelRim").x.size, 0.009, "wheel width");
  });
  readObjects({ changed, heavy, short, wide, tall, long, slope, smallWheel }, ({ site, weigh }) => {
    assertTriple(site("tall", "leftButtonPush").at, [0.0168, 0.045, 0.0432], "raised deck");
    assertTriple(site("tall", "palmRest").at, [0, 0.05, -0.018], "raised palm");
    assertTriple(site("long", "leftButtonPush").at, [0.0168, 0.0363, 0.0504], "long button");
    assertTriple(site("long", "grip").at, [0, 0.02, -0.014], "long grip");
    assertTriple(site("slope", "leftButtonPush").at, [0.0168, 0.0263, 0.0432], "sloping deck");
    assertTriple(site("smallWheel", "scrollWheelGrip").at, [0, 0.0388, 0.03], "small rim");
    assertTriple(site("smallWheel", "scrollWheelGrip", { scrollWheel: 90 }).at,
      [0, 0.0288, 0.04], "small rim after a quarter turn");
    assertTriple(site("wide", "leftButtonPush").at, [0.0192, 0.0363, 0.0432], "wider left");
    assertTriple(site("wide", "rightButtonPush").at, [-0.0192, 0.0363, 0.0432], "wider right");
    assert.deepEqual(site("wide", "scrollWheelGrip"), site("changed", "scrollWheelGrip"));
    assertNear(weigh("changed").mass, 0.13, "mouse");
    assertNear(weigh("heavy").mass, 0.15, "weighted mouse");
    assert.deepEqual(site("heavy", "leftButtonPush"), site("changed", "leftButtonPush"));
    assertTriple(site("short", "leftButtonPush").at, [0.0168, 0.0358, 0.0432], "short stroke");
    const wheel = site("changed", "scrollWheelGrip");
    for (const leftButton of [0, 0.00075, 0.0015]) {
      const state = { leftButton };
      assertTriple(site("changed", "leftButtonPush", state).at, [0.0168, 0.0363 - leftButton, 0.0432], "click");
      assert.deepEqual(site("changed", "scrollWheelGrip", state), wheel);
      assertNear(model.site("leftButtonPush", { leftButton: [leftButton] }).y, 0.0363 - leftButton, "model click");
    }
  });
});
