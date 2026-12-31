import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeLectern } from "./AutoMovieArchetypeLectern";

for (const detail of ["low", "high"] as const)
  test(`closes the lectern cabinet against the reading slope in ${detail} detail`, () => {
    const part = AutoMovieArchetypeLectern.part({
      width: 0.64, height: 1.2, depth: 0.4, panel: 0.02, slab: 0.025, slope: 20,
    });
    const fixture = openPartFixture({ desk: { part, detail } });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("desk"));
      const angle = Math.PI / 9;
      const rear = 1.2 - 0.025 * Math.cos(angle);
      const run = 0.4 * Math.cos(angle);
      for (const [id, start, end] of [
        ["sideLeft", 0, run], ["sideRight", 0, run],
        ["front", run - 0.02, run], ["back", 0, 0.02],
      ] as const) {
        const panel = appearance.parts.find((piece) => piece.id.endsWith(`body-${id}`));
        assert.ok(panel?.geometry.type === "mesh", id);
        const p = panel.geometry.mesh.positions;
        for (const along of [start, end]) {
          let top = -Infinity;
          for (let i = 0; i < p.length; i += 3) {
            const z = p[i + 2]! + (panel.transform?.translation.z ?? 0);
            if (Math.abs(z + run / 2 - along) < 1e-6)
              top = Math.max(top, p[i + 1]! + (panel.transform?.translation.y ?? 0));
          }
          assertNear(top, rear - along * Math.tan(angle), `${id} at ${along}`);
        }
      }
    } finally {
      fixture.close();
    }
  });

for (const params of [
  { mass: 22, width: 0.58, height: 1.16, depth: 0.4, slope: 15, slab: 0.02 },
  { mass: 30, width: 0.72, height: 1.3, depth: 0.46, slope: 25, slab: 0.025 },
])
  test(`the ${params.slope} degree lectern has a paper stop above the speaker edge and a recessed foot`, () => {
    const part = AutoMovieArchetypeLectern.part(params);
    assertPartDetail(part, {
      ports: ["top", "face"],
      label: `lectern-${params.slope}`,
    });
    readPart(part, (lectern) => {
      const { width, height, depth, slope, slab } = params;
      const radians = (slope * Math.PI) / 180;
      const c = AutoMovieGeometryMath.cos(radians);
      const s = AutoMovieGeometryMath.sin(radians);
      const run = depth * c;
      const face = lectern.port("face").at;
      assertNear(face[1], height - depth * s, "speaker edge");
      assertNear(face[2], run / 2 + slab * s, "overhang");
      lectern.spans([-width / 2, 0, -run / 2], [width / 2, height, run / 2 + slab * s]);
    });
  });

test("a nested lectern keeps its parent connection on the board even when a raised stop is drawn", () => {
  const attach = (detail: "low" | "high", height: number, wrapped: boolean) => {
    const lectern = AutoMovieArchetypeLectern.part({
      mass: 22,
      height,
      depth: 0.4,
      slope: 15,
      slab: 0.02,
    });
    const carrier = AutoMovieArchetypePart.assemble({
      base: "desk",
      uses: { desk: AutoMovieArchetypePart.use(lectern, { detail }) },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("desk", "base"), face: AutoMovieArchetypePart.ref("desk", "face") },
      sites: { face: AutoMovieArchetypePart.ref("desk", "face") },
    });
    const pin = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "sphere", radius: 0.002 },
        material: "steel",
        weight: { type: "measured", kg: 0.01 },
      },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    });
    const mount = AutoMovieArchetypePart.assemble({
      base: "child",
      uses: {
        child: wrapped ? AutoMovieArchetypePart.use(carrier) : AutoMovieArchetypePart.use(lectern, { detail }),
        pin: AutoMovieArchetypePart.use(pin),
      },
      joins: {
        mountPin: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("child", "face"), AutoMovieArchetypePart.ref("pin", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("child", "base"), pin: AutoMovieArchetypePart.ref("pin", "base") },
    });
    const fixture = openPartFixture({ mount, lectern: { part: lectern, detail } });
    try {
      const pinAt = fixture.port("mount", "pin").at;
      const faceAt = fixture.port("lectern", "face").at;
      assertNear(pinAt[1], faceAt[1], "board height");
      assertNear(pinAt[2], faceAt[2], "board edge");
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("lectern"));
      return { pinAt, parts: appearance.parts };
    } finally {
      fixture.close();
    }
  };
  for (const wrapped of [false, true]) {
    const low = attach("low", 1.16, wrapped);
    const high = attach("high", 1.16, wrapped);
    assert.deepEqual(high.pinAt, low.pinAt);
    assert.notDeepEqual(high.parts, low.parts);
    const raised = attach("high", 1.3, wrapped);
    assertNear(raised.pinAt[1] - high.pinAt[1], 0.14, "parent follows height edit");
  }
});
