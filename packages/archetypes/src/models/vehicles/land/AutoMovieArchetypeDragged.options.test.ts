import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeDragged } from "./AutoMovieArchetypeDragged";

test("drawn harrow refuses a fractional number of tines on each bar", () => {
  const harrow = {
    kind: "harrow", mass: 95, width: 1.2, length: 1.6, height: 0.18,
    barWidth: 0.05, barHeight: 0.06, tines: { bars: 3, each: 2.5 },
  } as const;
  assertArchetypeFault(AutoMovieArchetypeDragged.create(harrow), /each/);
  refusePart(AutoMovieArchetypeDragged.part(harrow), /each/);
});

test("drawn harrow puts two iron tines through each of three wooden bars down to the ground", () => {
  const colors = { metal: "#363041", wood: "#bd9050" };
  const harrow = (bars: number, each: number) => AutoMovieArchetypeDragged.part({
    kind: "harrow", width: 1.2, length: 1.6, height: 0.18,
    barWidth: 0.05, barHeight: 0.06, tines: { bars, each }, colors,
  });
  const fixture = openPartFixture({ tool: harrow(3, 2) });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("tool"));
    const palette = new Map(scene.materials.map((m) => [m.id, m.baseColor.hex]));
    const tines = scene.parts.filter(({ id }) => id.includes("body-tine"));
    assert.equal(tines.length, 6);
    assert.equal(scene.parts.length - tines.length, 5);
    for (const part of scene.parts)
      assert.equal(part.material && palette.get(part.material), tines.includes(part) ? colors.metal : colors.wood, part.id);
    const tips = tines.map((part) => {
      const { min, max } = AutoMovieGeometryModel.restExtent([part]);
      assertNear(min.y, 0, "tine point");
      assertNear(max.y, 0.21, "top of bar");
      return { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 };
    });
    for (const x of [-0.4, 0, 0.4])
      for (const z of [-0.375, 0.375])
        assert.equal(tips.filter((p) => Math.hypot(p.x - x, p.z - z) < 1e-6).length, 1);
    assertTriple(fixture.port("tool", "coupling").at, [0, 0.18, 0.8], "front bar");
  } finally {
    fixture.close();
  }
  refusePart(harrow(0, 2), /bars/);
  refusePart(harrow(3, 0), /each/);
});

test("drawn plough puts the two handles behind the share and the hitch ahead of it", () => {
  const sizes = { kind: "plough", length: 2.4, height: 0.55, handleHeight: 1.05, handleSpread: 0.74 } as const;
  const { model, site } = prepareArchetype(AutoMovieArchetypeDragged.create({ ...sizes, width: 0.25, mass: 60 }));
  assertNear(model.properties!.mass, 60, "plough");
  for (const [name, x, y, z] of [
    ["leftGrip", 0.37, 1.05, -1.2], ["rightGrip", -0.37, 1.05, -1.2], ["coupling", 0, 0.55, 1.2],
  ] as const) {
    const point = site(name);
    assertTriple([point.x, point.y, point.z], [x, y, z], name);
  }
  readPart(AutoMovieArchetypeDragged.part(sizes), (plough) => {
    plough.stands("leftGrip", [0.37, 1.05, -1.2]);
    plough.stands("rightGrip", [-0.37, 1.05, -1.2]);
    plough.stands("coupling", [0, 0.55, 1.2]);
    plough.stands("share", [0, 0, 0], [0, 1, 0]);
  });
  refusePart(AutoMovieArchetypeDragged.part({ ...sizes, handleSpread: 0 }), /handleSpread/);
});
