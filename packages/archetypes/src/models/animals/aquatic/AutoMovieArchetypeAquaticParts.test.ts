import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCrab } from "./AutoMovieArchetypeCrab";
import { AutoMovieArchetypeFish } from "./AutoMovieArchetypeFish";
import { AutoMovieArchetypeJellyfish } from "./AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeSquid } from "./AutoMovieArchetypeSquid";

test("registers aquatic animal part assemblies and tracks articulated structural variations", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model(id, root)));

  try {
    const crab = A.use(AutoMovieArchetypeCrab.part());
    const fish = A.use(AutoMovieArchetypeFish.part());
    const jellyfish = A.use(AutoMovieArchetypeJellyfish.part());
    const squid = A.use(AutoMovieArchetypeSquid.part());

    for (const [id, root] of [
      ["aquatic-crab", crab],
      ["aquatic-fish", fish],
      ["aquatic-jellyfish", jellyfish],
      ["aquatic-squid", squid],
    ] as const) {
      requireArchetypeFixture(session.add(A.model(id, root)));
      assert.equal(changes(id, root), false);
    }

    // Distinct proportions, fin/caudal sizes (unclamped H5), limb counts and contraction channels
    // each yield distinct compiler roots without mutating unrelated models.
    assert.equal(changes("aquatic-crab", A.use(AutoMovieArchetypeCrab.part({ width: 0.14, legPairs: 5 }))), true);
    assert.equal(changes("aquatic-fish", A.use(AutoMovieArchetypeFish.part({ length: 0.4, caudalSpread: 0.15 }))), true);
    assert.equal(changes("aquatic-jellyfish", A.use(AutoMovieArchetypeJellyfish.part({ tentacles: 4, arms: 2 }))), true);
    assert.equal(changes("aquatic-squid", A.use(AutoMovieArchetypeSquid.part({ mantleLength: 0.5, arms: 6 }))), true);
    assert.equal(changes("aquatic-squid", A.use(AutoMovieArchetypeSquid.part({ mantleLength: 0.5, arms: 6 }))), false);
  } finally {
    session.close();
  }
});

test("keeps mass, places and size of aquatic animal parts in high detail", () =>
  assertHighDetailKeeps({
    crab: AutoMovieArchetypeCrab.part(),
    fish: AutoMovieArchetypeFish.part(),
    jellyfish: AutoMovieArchetypeJellyfish.part(),
    squid: AutoMovieArchetypeSquid.part(),
  }));

for (const detail of ["low", "high"] as const)
  test(`contraction moves the public margin and the mesh together in ${detail} detail`, () => {
    const roots = {
      squid: A.use(AutoMovieArchetypeSquid.part({ mantleDiameter: 0.1, mantleLength: 0.4 }), { detail }),
      jelly: A.use(AutoMovieArchetypeJellyfish.part({
        bellDiameter: 0.24, bellHeight: 0.1, bellWall: 0.012,
        tentacles: 4, tentacleLinks: 3, tentacleLength: 0.45,
      }), { detail }),
    };
    const fixture = openPartFixture(roots);
    try {
      // Each joint has the same transverse axis at both ends. The relaxed strands trail along -Z.
      assert.ok(Math.abs(fixture.extent("jelly").min.z + 0.45) < 1e-6);
      // A 30% pulse draws the middle of the 12 mm bell wall inward by 34.2 mm.
      // The squid narrows by 30% along the mantle while its length stays fixed.
      for (const [id, open, shut, height, raised] of [
        ["jelly", 0.12, 0.0858, 0.1, 0.115],
        ["squid", 0.05, 0.035, 0.4, 0.4],
      ] as const) {
        const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
        const compiled = requireArchetypeFixture(
          AutoMovieGeometryModel.assemblePart({ id, root: roots[id] }),
        );
        const control = compiled.controls.contraction;
        assert.ok(control, id);
        const moving = appearance.parts.flatMap((part) => {
          if (part.geometry.type !== "mesh" || !part.geometry.mesh.targets?.length) return [];
          const { mesh } = part.geometry;
          assert.equal(mesh.targets?.length, 1);
          const target = mesh.targets![0]!;
          const coupling = compiled.statedRig?.couplings?.find((row) =>
            row.type === "table" && row.follower.of === target.name);
          assert.ok(coupling?.type === "table", target.name);
          assert.equal(coupling.leader.of, control.target);
          assert.deepEqual(coupling.rows, [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }]);
          assert.equal(target.positions.length, mesh.positions.length);
          return [{ part, mesh, delta: target.positions }];
        });
        assert.ok(moving.length > 0, id);
        for (const contraction of [0, 0.5, 1, 0]) {
          const at = (port: string) => fixture.port(id, port, { contraction }).at;
          const radius = open + contraction * (shut - open);
          const length = height + contraction * (raised - height);
          assertTriple(at("margin"), [radius, 0, 0], id + " margin", 1e-9);
          assertTriple(at("base"), [0, 0, 0], id + " base", 1e-9);
          if (id === "jelly") {
            assertTriple(at("crown"), [0, 0, length], "crown", 1e-9);
            assertTriple(at("tentacle1Root"), [radius - 0.006, 0, 0], "first root", 1e-9);
            assertTriple(at("tentacle3Root"), [0, radius - 0.006, 0], "third root", 1e-9);
          }
          const drawn = AutoMovieGeometryModel.restExtent(moving.map(({ part, mesh, delta }) => {
            const positions = Array.from(mesh.positions, (value, i) => value + contraction * delta[i]!);
            return { ...part, geometry: { type: "mesh" as const, mesh: { ...mesh, positions } } };
          }));
          assert.ok(Math.abs(drawn.max.x - radius) < 1e-6, `${id} radius at ${contraction}`);
          assert.ok(Math.abs(drawn.max.z - length) < 1e-6, `${id} height at ${contraction}`);
        }
      }
    } finally {
      fixture.close();
    }
  });
