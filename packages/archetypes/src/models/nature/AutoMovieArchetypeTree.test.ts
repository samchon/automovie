import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { measureArchetypeJoin } from "../../internal/test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeTree as Tree } from "./AutoMovieArchetypeTree";

for (const detail of ["low", "high"] as const)
  test(`the ${detail} trunk reaches both branch surfaces at their stated heights`, () => {
    for (const dbh of [0.6, 1]) {
      const tree = prepareArchetype(Tree.create({
        kind: "whiteOak", source: "specimen", height: 24, dbh, crownBase: 0.5, moisture: 0.7,
        branches: 2, branchHeight: 2, branchGap: 0.75, branchLength: 2,
        branchDiameter: 0.14, divergence: 137.5, seatOut: 0.45, rupture: 57e6, detail,
      }, 5), { tables: ["pose", "gap", "mesh"] });
      const measure = measureArchetypeJoin(tree.publication);
      const pose = requireArchetypeFixture(tree.reader.read({ type: "pose", state: {} }));
      const { mesh } = requireArchetypeFixture(tree.reader.read({
        type: "mesh", part: "trunk", state: {},
      }));
      assert.ok(mesh.indices);
      const nearest = AutoMovieGeometryMeshInspectionOperations.prepareNearestSurfacePoint(
        mesh.positions, mesh.indices,
      );
      const diagonal = Math.SQRT1_2 * dbh / 2;
      // A primitive cylinder has cardinal vertices but need not have a
      // vertex at 45 degrees. Use its actual facet at breast height there.
      const reference = nearest([diagonal, Tree.BREAST_HEIGHT, diagonal]);
      assert.ok(reference);
      if (detail === "high") assert.ok(reference.distance <= 1e-10);
      for (const y of [0.6, 1.8]) {
        const face = nearest([0, y, dbh / 2]);
        assert.ok(face && face.distance <= 1e-10);
        const hit = nearest([reference.point[0], y, reference.point[2]]);
        assert.ok(hit && hit.distance <= 1e-10, `bole at ${y} m: ${hit?.distance} m`);
      }
      for (const k of [0, 1] as const) {
        const branch = `branch${k}` as const;
        const join = measure(pose, "trunk", branch);
        assert.ok(join.gap <= 1e-10, `${branch} misses the trunk by ${join.gap} m`);
        assert.ok(join.otherInside > 0 && join.otherInside < 1, branch);
        assert.ok(Math.abs(tree.site(branch).y - (2 + k * 0.75)) <= 1e-10);
        const gap = requireArchetypeFixture(tree.reader.read({
          type: "gap", from: ["trunk"], to: [branch], state: {},
        }));
        assert.equal(gap.metres, 0);
      }
    }
  });

for (const kind of Tree.KINDS)
  test(`the ${kind} buttress ends below the usable bole and branch contacts`, () => {
    const tree = prepareArchetype(Tree.create({
      kind, source: "specimen", height: 24, dbh: 1, crownBase: 0.5, moisture: 0.7,
      branches: 2, branchHeight: 2, branchGap: 0.75, branchLength: 2,
      branchDiameter: 0.14, divergence: 137.5, seatOut: 0.45, rupture: 57e6,
      detail: "high",
    }, 5), { tables: ["mesh", "pose", "gap"] });
    const radius = tree.affordance("bole").radius!;
    assert.equal(radius, 0.5);
    const { mesh } = requireArchetypeFixture(tree.reader.read({
      type: "mesh", part: "trunk", state: {},
    }));
    const p = mesh.positions;
    const diagonals: number[] = [];
    for (let i: number = 0; i < p.length; i += 3) {
      const x = p[i]!;
      const y = p[i + 1]!;
      const z = p[i + 2]!;
      if (y < radius || x <= 0 || Math.abs(x - z) > 1e-10) continue;
      diagonals.push(y);
      assert.ok(Math.abs(Math.sqrt(x * x + z * z) - radius) < 1e-10, `diagonal at ${y}`);
    }
    assert.ok(diagonals.some((y) => Math.abs(y - radius) < 1e-10));
    assert.ok(diagonals.some((y) => Math.abs(y - 12) < 1e-10));
    for (const k of [0, 1] as const) {
      const branch = `branch${k}` as const;
      const gap = requireArchetypeFixture(tree.reader.read({
        type: "gap", from: ["trunk"], to: [branch], state: {},
      }));
      assert.equal(gap.metres, 0);
      const seat = tree.site(`seat${k}`);
      assert.ok(Math.abs(seat.y - tree.site(branch).y - 0.07) < 1e-10);
      assert.ok(Math.abs(Math.sqrt(seat.x * seat.x + seat.z * seat.z) - radius - 0.45) < 1e-10);
    }
  });

for (const [kind, seed] of [["whiteOak", 5], ["douglasFir", 11]] as const)
  test(`the ${kind} root flare preserves the bole and the crown joint`, () => {
    const params: Tree.IParams = kind === "whiteOak" ? {
      kind, branches: 2, branchHeight: 2, branchGap: 0.75, branchLength: 2,
      branchDiameter: 0.14, divergence: 137.5, seatOut: 0.45, rupture: 57e6,
    } : { kind };
    const low = Tree.create({ ...params, detail: "low" }, seed);
    const high = Tree.create({ ...params, detail: "high" }, seed);
    assert.deepEqual(low, Tree.create(params, seed));
    assertArchetypeDetail(low, high);
    const tree = prepareArchetype(high);
    const trunk = tree.model.parts.find(({ id }) => id === "trunk")!.geometry;
    assert.ok(trunk.type === "mesh");
    const p = trunk.mesh.positions;
    const y = p.filter((_, i) => i % 3 === 1);
    const { height, crownBase, dbh } = tree.model.dimensions;
    assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - height! * crownBase!) < 1e-10);
    assert.ok(Math.abs(2 * tree.site("trunk").z - dbh!) < 1e-10);
    let root: number = 0;
    const foot: number = Math.min(...y);
    for (let i: number = 0; i < p.length; i += 3)
      if (p[i + 1] === foot) root = Math.max(root, p[i]! * p[i]! + p[i + 2]! * p[i + 2]!);
    assert.ok(Math.sqrt(root) > dbh! / 2);
  });
