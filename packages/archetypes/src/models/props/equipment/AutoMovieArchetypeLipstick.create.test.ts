import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { posedPiece } from "../../../internal/test/archetypes/posedPiece";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";

const colors = { works: "#6a5744", case: "#183950", bullet: "#ad2145" };
const stick = {
  caseLength: 0.08, baseLength: 0.02, width: 0.024, tipDiameter: 0.012,
  exposure: 0.018, turn: 270, wall: 0.25, mass: 0.027, colors,
};

function span(points: readonly IAutoMovieVector3[]) {
  const heights = points.map(({ z }) => z);
  // The case rests on the table, one outer radius below its axis.
  const radii = points.map(({ x, y }) => Math.hypot(x, y - 0.012));
  return {
    start: Math.min(...heights), end: Math.max(...heights),
    bore: Math.min(...radii), radius: Math.max(...radii),
  };
}

for (const detail of ["low", "high"] as const)
  test(`keeps the lipstick cup, wax and sliding cap clear through both strokes in ${detail} detail`, () => {
    const { model, reader, site, affordance } = prepareArchetype(
      AutoMovieArchetypeLipstick.create({ ...stick, capLength: 0.03, detail }),
      { tables: ["mesh", "pose"] },
    );
    const piece = posedPiece(model, reader);
    assertNear(model.properties!.mass, 0.027, "whole lipstick");
    const range = (name: string) => reader.joints.find(({ id }) => id === name)?.axes[0]?.range;
    assert.deepEqual(range("twist"), [0, 270]);
    assert.deepEqual(range("cap"), [0, 0.03]);
    const barrel = span(piece("case", colors.case));
    assertTriple([barrel.start, barrel.end, barrel.radius], [0.02, 0.08, 0.012], "case");
    assertNear(barrel.bore, 0.0105, "case bore");
    const base = span(piece("base", colors.works));
    assertNear(base.end, barrel.start, "ring meets the case");
    for (const [name, length] of [["grip", 0.06], ["capGrip", 0.024]] as const) {
      const { surface } = affordance(name);
      assert.ok(surface?.type === "line");
      assertNear(surface.radius, barrel.radius, name + " radius");
      assertNear(Math.abs(surface.points[1]!.x - surface.points[0]!.x), length, name + " span");
    }
    const normal = AutoMovieGeometryQuaternion.rotateVector(affordance("face").frame.rotation, { x: 0, y: 1, z: 0 });
    assertTriple([normal.x, normal.y, normal.z], [0, 0, 1], "application direction");
    for (const [twist, tip] of [[0, 0.098], [135, 0.089], [270, 0.08]] as const)
      for (const cap of [0, 0.015, 0.03]) {
        const state = { twist: [twist], cap: [cap] };
        const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
        const ring = pose.parts.find(({ name }) => name === "base")?.transform;
        assert.ok(ring);
        const marker = AutoMovieGeometryQuaternion.rotateVector(ring.rotation, { x: 1, y: 0, z: 0 });
        const angle = twist * Math.PI / 180;
        assertTriple([marker.x, marker.y, marker.z], [Math.cos(angle), -Math.sin(angle), 0], "ring turns about -Z");
        const wax = piece("bullet", colors.bullet, state);
        const bullet = span(wax);
        const cup = span(piece("cup", colors.works, state));
        const cover = span(piece("cap", colors.case, state));
        const end = span(piece("capEnd", colors.case, state));
        const face = site("face", state);
        assertTriple([face.x, face.y, face.z], [0, 0.012, tip], "tip on the axis");
        assertTriple([bullet.start, bullet.end, bullet.radius], [tip - 0.018, tip, 0.006], "wax");
        const lower = Math.max(...wax.filter(({ y }) => y < 0.00601).map(({ z }) => z));
        assertNear(lower, detail === "high" ? tip - 0.009 : tip, "lower edge of the cut");
        assertNear(cup.end, bullet.start, "cup supports the wax");
        assertNear(cup.start, tip - 0.06, "cup bottoms out only at full twist");
        assert.ok(cup.radius < barrel.bore && cup.radius > bullet.radius);
        assertTriple([cover.start, cover.end, cover.radius], [0.08 + cap, 0.104 + cap, 0.012], "cap");
        assertNear(cover.bore - bullet.radius, 0.0045, "difference of the bore and wax radii");
        assertNear(end.start, cover.end, "cap closes at its rim");
        assertNear(end.end, 0.11 + cap, "outside of cap");
        assert.ok(end.start - bullet.end >= 0.006 - 1e-9, "axial clearance");
        const grip = site("grip", state);
        const capGrip = site("capGrip", state);
        assertTriple([grip.x, grip.y, grip.z], [0, 0.012, 0.05], "fixed grip");
        assertTriple([capGrip.x, capGrip.y, capGrip.z], [0, 0.012, 0.092 + cap], "grip travels with cap alone");
      }
  });

test("leaves the lipstick drive usable without a cap and rejects a cap shorter than the wax", () => {
  const bare = prepareArchetype(AutoMovieArchetypeLipstick.create(stick), { tables: ["pose"] });
  assert.ok(!bare.model.parts.some(({ name }) => name === "cap" || name === "capEnd"));
  assert.ok(!bare.reader.joints.some(({ id }) => id === "cap"));
  assert.ok(!bare.model.affordances.some(({ id }) => id === "capGrip"));
  assertNear(bare.site("face", { twist: [135] }).z, 0.089, "bare half stroke");
  const short = AutoMovieArchetypeLipstick.create({ ...stick, capLength: 0.017 });
  const faults = requireDrawnFaults(archetypeFamilyCompiler.model.compile(short));
  assert.ok(faults.some(({ segments }) => segments.includes("capLength")));
  assertNear(bare.site("face", { twist: [270] }).z, 0.08, "retained full stroke");
});
