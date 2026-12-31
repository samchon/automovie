import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartUse, IAutoMovieRigSymmetry } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCrab } from "./AutoMovieArchetypeCrab";
import { AutoMovieArchetypeFish } from "./AutoMovieArchetypeFish";
import { AutoMovieArchetypeJellyfish } from "./AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeSquid } from "./AutoMovieArchetypeSquid";

test("registers aquatic animal part assemblies and tracks articulated structural variations", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(AutoMovieArchetypePart.model(id, root)));

  try {
    const crab = AutoMovieArchetypePart.use(AutoMovieArchetypeCrab.part());
    const fish = AutoMovieArchetypePart.use(AutoMovieArchetypeFish.part());
    const jellyfish = AutoMovieArchetypePart.use(AutoMovieArchetypeJellyfish.part());
    const squid = AutoMovieArchetypePart.use(AutoMovieArchetypeSquid.part());

    for (const [id, root] of [
      ["aquatic-crab", crab],
      ["aquatic-fish", fish],
      ["aquatic-jellyfish", jellyfish],
      ["aquatic-squid", squid],
    ] as const) {
      requireArchetypeFixture(session.add(AutoMovieArchetypePart.model(id, root)));
      assert.equal(changes(id, root), false);
    }

    // Distinct proportions, fin/caudal sizes (unclamped H5), limb counts and contraction channels
    // each yield distinct compiler roots without mutating unrelated models.
    assert.equal(changes("aquatic-crab", AutoMovieArchetypePart.use(AutoMovieArchetypeCrab.part({ width: 0.14, legPairs: 5 }))), true);
    assert.equal(changes("aquatic-fish", AutoMovieArchetypePart.use(AutoMovieArchetypeFish.part({ length: 0.4, caudalSpread: 0.15 }))), true);
    assert.equal(changes("aquatic-jellyfish", AutoMovieArchetypePart.use(AutoMovieArchetypeJellyfish.part({ tentacles: 4, arms: 2 }))), true);
    assert.equal(changes("aquatic-squid", AutoMovieArchetypePart.use(AutoMovieArchetypeSquid.part({ mantleLength: 0.5, arms: 6 }))), true);
    assert.equal(changes("aquatic-squid", AutoMovieArchetypePart.use(AutoMovieArchetypeSquid.part({ mantleLength: 0.5, arms: 6 }))), false);
  } finally {
    session.close();
  }
});

test("the jellyfish and squid parts take their authored colors", () => {
  const fixture = openPartFixture({
    jelly: AutoMovieArchetypeJellyfish.part({
      colors: { bell: "#112233", tentacles: "#223344", arms: "#334455" },
    }),
    squid: AutoMovieArchetypeSquid.part({
      colors: { body: "#445566", limbs: "#556677" },
    }),
  });
  try {
    assert.deepEqual(Object.keys(tallyPartColors(fixture, "jelly")).sort(),
      ["#112233", "#223344", "#334455"]);
    assert.deepEqual(Object.keys(tallyPartColors(fixture, "squid")).sort(),
      ["#445566", "#556677"]);
  } finally {
    fixture.close();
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
      squid: AutoMovieArchetypePart.use(AutoMovieArchetypeSquid.part({ mantleDiameter: 0.1, mantleLength: 0.4 }), { detail }),
      jelly: AutoMovieArchetypePart.use(AutoMovieArchetypeJellyfish.part({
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
            assertTriple(at("tentacle2Root"), [0, radius - 0.006, 0], "second root", 1e-9);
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

test("spreads nine arms and twelve tentacles evenly through a pulse", () => {
  const jelly = AutoMovieArchetypeJellyfish.part({
    bellDiameter: 0.24, bellWall: 0.012, arms: 9, tentacles: 12, massKg: 0.5,
  });
  const squid = AutoMovieArchetypeSquid.part({
    mantleDiameter: 0.08, arms: 10, armLength: 0.2, tentacleLength: 0.4,
  });
  const roots = (parent: string, count: number) => Object.fromEntries(
    Array.from({ length: count }, (_, i) => {
      const name = `arm${i + 1}Root`;
      return [name, AutoMovieArchetypePart.ref(parent, name)];
    }),
  );
  const fixture = openPartFixture({
    jelly: { ...jelly, ports: { ...jelly.ports, ...roots("bell", 9) } },
    squid: { ...squid, ports: { ...squid.ports, ...roots("head", 10) } },
  });
  try {
    for (const contraction of [0, 0.5, 1]) {
      for (const [id, limb, count, radius] of [
        ["jelly", "tentacle", 12, 0.114 - contraction * 0.0342],
        ["jelly", "arm", 9, 0.042],
        ["squid", "arm", 10, 0.018],
      ] as const) {
        const tips = Array.from({ length: count }, (_, i) =>
          fixture.port(id, limb + (i + 1) + "Tip", { contraction }).at);
        for (const [i, [x, y, z]] of tips.entries()) {
          const name = limb + (i + 1) + "Root";
          const height = id === "squid" ? -0.054 : limb === "arm" ? 0.018 : 0;
          const reach = id === "squid" ? 0.2 : limb === "arm" ? 0.2475 : 0.45;
          assertTriple(fixture.port(id, name, { contraction }).at, [x, y, height], name, 1e-9);
          assert.ok(Math.abs(z - height + reach) < 1e-9, name);
          const [nextX, nextY] = tips[(i + 1) % count]!;
          assert.ok(Math.abs(Math.hypot(x, y) - radius) < 1e-9, id + limb + i);
          assert.ok(x * nextY > y * nextX, id + limb + i);
          assert.ok(Math.abs(Math.hypot(nextX - x, nextY - y) -
            2 * radius * Math.sin(Math.PI / count)) < 1e-9, id + limb + i);
        }
      }
    }
    assert.ok(Math.abs(fixture.weigh("jelly").mass - 0.5) < 1e-9);
    assertTriple(fixture.port("squid", "arm1Tip").at, [0.018, 0, -0.254], "arm reach");
    assertTriple(fixture.port("squid", "leftTentacleTip").at, [0.0162, 0, -0.454], "tentacle reach");
  } finally {
    fixture.close();
  }
});

for (const [name, make, moving] of [
  ["jellyfish", AutoMovieArchetypeJellyfish.part, "bell"],
  ["squid", AutoMovieArchetypeSquid.part, "mantle"],
] as const)
  test(`the ${name} takes a new material but refuses a rigid drawing on its moving ${moving}`, () => {
    const drawing = { type: "bevel", width: 0.1, height: 0.05, depth: 0.08, inset: 0.005 } as const;
    const custom = make({ material: "rubber", massKg: 0.75, drawing });
    const natural = make({ material: "rubber", massKg: 0.75 });
    const fixture = openPartFixture({
      plain: natural, low: AutoMovieArchetypePart.use(custom, { detail: "low" }),
      high: AutoMovieArchetypePart.use(natural, { detail: "high" }), refused: AutoMovieArchetypePart.use(custom, { detail: "high" }),
    });
    try {
      const { compiler } = fixture;
      const appearance = (id: string) => requireArchetypeFixture(compiler.parts.appearance(id)).parts;
      assert.deepEqual(appearance("low"), appearance("plain"));
      const solids = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id: "low" }, { type: "solids" },
      ));
      assert.deepEqual([...new Set(Object.values(solids).flat().map((s) => s.material))], ["rubber"]);
      assert.ok(Math.abs(fixture.weigh("low").mass - 0.75) < 1e-9);
      const result = compiler.parts.appearance("refused");
      assert.equal(result.success, false);
      assert.deepEqual(result.errors.map((error) => {
        assert.equal(error.domain, "compiler");
        return [error.producer, error.kind, error.value];
      }), [["model.drawing", "unsupported", moving]]);
      assert.ok(result.value);
      assert.deepEqual(result.value.parts, appearance("high"));
    } finally {
      fixture.close();
    }
  });

test("a squid mirrors every off-centre arm through its hinge travel", () => {
  for (const arms of [6, 8, 10]) {
    const squid = AutoMovieArchetypeSquid.part({ arms });
    const fixture = openPartFixture({ squid });
    try {
      const rig = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "squid" }, { type: "statedRig" },
      ));
      const pairs = rig?.symmetries?.[0]?.parts;
      assert.ok(pairs);
      for (let i = 1; i <= arms; ++i) {
        const name = "arm" + i;
        const [x] = fixture.port("squid", name + "Tip").at;
        const other: readonly IAutoMovieRigSymmetry.IPart[] = pairs.filter(({ from }) => from === name);
        assert.equal(other.length, Math.abs(x) < 1e-9 ? 0 : 1);
        if (!other.length) continue;
        const peer: string = other[0]!.to;
        assert.ok(pairs.some(({ from, to }) => from === peer && to === name));
        for (const turn of [-90, 0, 90]) {
          const [a, b, c] = fixture.port("squid", name + "Tip", { [name]: turn }).at;
          assertTriple(fixture.port("squid", peer + "Tip", { [peer]: turn }).at, [-a, b, c], name, 1e-9);
          assert.ok(Math.abs(c - (turn === 0 ? -0.234 : -0.054)) < 1e-9);
        }
      }
    } finally {
      fixture.close();
    }
  }
});
