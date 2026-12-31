import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeDinghy } from "./AutoMovieArchetypeDinghy";

for (const jib of ["fitted", "none"] as const)
  test(`mainsheet return joins the moving clew to a fixed block with jib ${jib}`, () => {
    const boat = AutoMovieArchetypeDinghy.part({
      jib, boom: 2.2, mastAhead: 0.9, gooseneck: 1.15, sheetDiameter: 0.012, floorHeight: 0.01,
      build: { sheet: { ...AutoMovieArchetypeDinghy.BUILD.sheet, up: 0.19, ahead: -0.17, swing: 85 } },
    });
    const fixture = openPartFixture({ boat });
    const ref = { type: "reference", target: "part-model", id: "boat" } as const;
    const products = () => {
      try {
        const model = fixture.compiler.model;
        const spans = requireArchetypeFixture(model.product(ref, { type: "lines" }));
        const returns = spans.filter(({ id }) => id.split(":").at(-1) === "mainSheetReturn");
        assert.equal(returns.length, 1);
        const line = returns[0]!;
        assert.ok(line.from.type === "part" && line.from.part !== null);
        const end = line.from.part;
        const drivers = requireArchetypeFixture(model.product(ref, { type: "drivenParts" }));
        const moves = Object.keys(drivers).filter((name) => drivers[name]!.includes(end));
        assert.deepEqual(moves.map((id) => id.split(":").at(-1)), ["boom"]);
        const publication = requireArchetypeFixture(model.compile({ target: "part-model", id: "boat" }));
        const reader = requireArchetypeFixture(model.prepare(publication, { tables: ["span"], sites: [] }));
        const reaches = new Map([-60, -30, 0, 30, 60].map((angle) => {
          const { span } = requireArchetypeFixture(reader.read({
            type: "span", line: line.id, state: { [moves[0]!]: [angle] },
          }));
          return [angle, span] as const;
        }));
        return {
          line, reaches,
          scene: requireArchetypeFixture(model.product(ref, { type: "scene" })),
        };
      } finally {
        fixture.close();
      }
    };
    const { line: { from, to, radius }, reaches, scene } = products();
    assert.equal(radius, 0.006, "sheet radius");
    assert.ok(to.type === "part" && to.part === null);
    assertTriple([to.at.x, to.at.y, to.at.z], [0, 0.2, -0.17], "block on hull");
    assert.ok(from.type === "part" && from.part !== null);
    const end = from.part;
    const carrier = scene.parts.find((p) => p.id === end);
    assert.ok(carrier?.transform);
    const { translation, rotation } = carrier.transform;
    const point = AutoMovieGeometryRigidTransform.preparePoint({ position: translation, rotation })(from.at);
    assertTriple([point.x, point.y, point.z], [0, 1.15, -1.3], "sheet fastened at clew");
    readPart(boat, (sail) => {
      assert.equal(sail.sites().includes("jibClew"), jib === "fitted");
      if (jib === "none") sail.omits("jib");
      else {
        for (const angle of [-20, 0, 20]) {
          sail.shifts("clew", { jib: angle }, [0, 0, 0]);
          sail.shifts("sheetBlock", { jib: angle }, [0, 0, 0]);
          if (angle !== 0)
            assert.notDeepEqual(sail.port("jibClew", { jib: angle }).at, sail.port("jibClew").at);
        }
        sail.refuses({ jib: 20.01 }, { jib: -20.01 });
      }
      const reach = (boom: number, sheetSwing: number) => {
        const state = { boom, sheetSwing };
        const [x, y, z] = sail.port("clew", state).at;
        const radians = boom * Math.PI / 180;
        assertTriple([x, y, z], [-2.2 * Math.sin(radians), 1.15, 0.9 - 2.2 * Math.cos(radians)], "clew");
        assertTriple(sail.port("sheetBlock", state).at, [0, 0.2, -0.17], "fixed block");
        const span = reaches.get(boom)!;
        assertTriple([span.from.x, span.from.y, span.from.z], [x, y, z], "line leaves the moving clew");
        assertTriple([span.to.x, span.to.y, span.to.z], [0, 0.2, -0.17], "line returns to the block");
        assertNear(span.length, Math.hypot(x, y - 0.2, z + 0.17), "return length");
        return span.length;
      };
      const out = reach(60, 0);
      const halfway = reach(30, -85);
      assert.ok(out > halfway && halfway > reach(0, 0));
      assertNear(reach(-30, 85), halfway, "equal reach on either tack");
      assertNear(reach(-60, 85), out, "tail swing leaves the return span alone");
      sail.refuses({ sheetSwing: 85.01 }, { sheetSwing: -85.01 });
    });
  });
