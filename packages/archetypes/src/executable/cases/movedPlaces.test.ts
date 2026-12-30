import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath, AutoMovieGeometryModel, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPlace,
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeCellFront as Cell } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeCrowdBarrier as Barrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypePart as Part } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBunkBed as Bunk } from "../../models/furniture/AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib as Crib } from "../../models/furniture/AutoMovieArchetypeCrib";
import { AutoMovieArchetypeShoppingTrolley as Trolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeDrawerUnit as DrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeRetailCheckout as RetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { AutoMovieArchetypeBag as Bag } from "../../models/props/container/AutoMovieArchetypeBag";
import { AutoMovieArchetypeBox as Box } from "../../models/props/container/AutoMovieArchetypeBox";
import { AutoMovieArchetypeSelfieStick as SelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { AutoMovieArchetypeCamera as Camera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { AutoMovieArchetypeComputerMouse as ComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";
import { AutoMovieArchetypeDesktopKeyboard as DesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeEarbuds as Earbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { AutoMovieArchetypeHeadphones as Headphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";
import { AutoMovieArchetypeLaptop as Laptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { AutoMovieArchetypePaymentHardware as PaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { AutoMovieArchetypePhone as Phone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypePresentationTools as PresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { AutoMovieArchetypeProductionGear as Gear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { AutoMovieArchetypeStylus as Stylus } from "../../models/props/instrument/AutoMovieArchetypeStylus";
import { AutoMovieArchetypeTablet as Tablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import { AutoMovieArchetypeWatch as Watch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { AutoMovieArchetypeTable as Table } from "../../models/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeKettlebell as Kettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { AutoMovieArchetypeTrampoline as Trampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeCymbal as Cymbal } from "../../models/music/AutoMovieArchetypeCymbal";
import { AutoMovieArchetypeDrumKit as DrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { AutoMovieArchetypeDrumstick as Drumstick } from "../../models/music/AutoMovieArchetypeDrumstick";
import { AutoMovieArchetypeSideDrum as SideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeDrinkware as Drinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypePourVessel as PourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";
import { AutoMovieArchetypeVase as Vase } from "../../models/props/container/AutoMovieArchetypeVase";
import { AutoMovieArchetypeBroom as Broom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import { AutoMovieArchetypeCraftTool as CraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { AutoMovieArchetypeHammer as Hammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
import { AutoMovieArchetypeHandSaw as HandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeMop as Mop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { AutoMovieArchetypeRake as Rake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { AutoMovieArchetypeScissors as Scissors } from "../../models/props/tool/AutoMovieArchetypeScissors";
import { AutoMovieArchetypeScrewdriver as Screwdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeShavingRazor as ShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeShovel as Shovel } from "../../models/props/tool/AutoMovieArchetypeShovel";
import { AutoMovieArchetypeSpinningRod as SpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { AutoMovieArchetypeTableKnife as TableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";
import { AutoMovieArchetypeWoodStock as WoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import { AutoMovieArchetypeWoodworkingTool as WoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { AutoMovieArchetypeBall as Ball } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeDiscus as Discus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { AutoMovieArchetypeGolfTee as GolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { AutoMovieArchetypeHammerThrow as HammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { AutoMovieArchetypeJavelin as Javelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { AutoMovieArchetypeRelayBaton as RelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";

const location = { file: "movedPlaces.test.ts", line: 1, column: 1 } as const;

for (const detail of ["low", "high"] as const) {
  test(`Preserve clear gaps and pitch in repeated assemblies: crib gaps at ${detail}`, () => {
    const fixture = openPartFixture({
      crib: Part.use(Crib.part({ length: { dimension: "depth" }, width: 0.8 }), {
        detail, draw: { family: "cot", units: { depth: "m" }, fixed: { depth: 1.6 } },
      }),
    });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product({ target: "part-model", id: "crib" }, { type: "scene" }),
      );
      const columns = new Map<number, Set<number>>();
      for (const { id, transform } of scene.parts) {
        if (!id.includes("slatSide") || !transform) continue;
        const { x, z } = transform.translation;
        const row = columns.get(x) ?? new Set<number>();
        row.add(z);
        columns.set(x, row);
      }
      assert.equal(columns.size, 2);
      for (const row of columns.values()) {
        const zs = [...row].sort((a, b) => a - b);
        assert.equal(zs.length, 20);
        for (let i = 0; i < zs.length; ++i)
          assert.ok(Math.abs(zs[i]! - (i * 0.08 - 0.76)) < 1e-9);
      }
      assert.ok(Math.abs(fixture.weigh("crib").mass - 25) < 1e-9);
    } finally {
      fixture.close();
    }
  });

  test(`Preserve clear gaps and pitch in repeated assemblies: bunk pitch at ${detail}`, () => {
    const fixture = openPartFixture({
      bed: Part.use(Bunk.part({ gap: { dimension: "rise" }, clearance: 0.35 }), {
        detail, draw: { family: "cabin", units: { rise: "m" }, fixed: { rise: 1.1 } },
      }),
    });
    try {
      assert.equal(fixture.sites("bed").filter((id) => /^rung\d+$/.test(id)).length, 5);
      for (let i = 0; i < 5; ++i) {
        const grip = fixture.port("bed", `rung${i}`);
        assert.ok(Math.abs(grip.at[1] - (i + 0.5) * 0.29) < 1e-9);
        assert.ok(Math.abs(grip.out[0] - 1) < 1e-9);
      }
    } finally {
      fixture.close();
    }
  });

  test(`Preserve clear gaps and pitch in repeated assemblies: basket wire pitch at ${detail}`, () => {
    const fixture = openPartFixture({
      cart: Part.use(Trolley.part({
        length: 1.125, rearGap: 0.125, width: 0.625, wire: 0.005,
        basketDepth: 0.3, wirePitch: { dimension: "pitch" },
      }), {
        detail, draw: { family: "basket", units: { pitch: "m" }, fixed: { pitch: 0.125 } },
      }),
    });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product({ target: "part-model", id: "cart" }, { type: "scene" }),
      );
      const wires = scene.parts.filter(({ id }) => /wires(Along|Across|Up)/.test(id));
      // Six across and nine along the floor. Three courses above it and 26 distinct uprights.
      assert.equal(wires.length, 6 + 9 + 4 * 3 + 26);
      const uprights = wires.filter(({ id }) => id.includes("wiresUp"));
      const points = new Set(uprights.map(({ transform }) => {
        assert.ok(transform);
        const { x, z } = transform.translation;
        return `${x},${z}`;
      }));
      assert.equal(points.size, 26);
      assert.ok(Math.abs(fixture.weigh("cart").mass - 23) < 1e-9);
    } finally {
      fixture.close();
    }
  });
}

for (const [family, make] of [
  ["crib", (n: number) => Crib.part({ sideSlats: n, endSlats: n })],
  ["bunk", (n: number) => Bunk.part({ rungs: n })],
  ["trolley", (n: number) => Trolley.part({ wires: { across: n, along: n, up: n } })],
] as const)
  test(`Preserve clear gaps and pitch in repeated assemblies without mounting each ${family} element`, () => {
    const mounts = vi.spyOn(Part, "fixed");
    try {
      const work = [8, 16].map((count) => {
        mounts.mockClear();
        make(count);
        return mounts.mock.calls.length;
      });
      assert.ok(work[0]! > 0);
      assert.equal(work[1], work[0]);
    } finally {
      mounts.mockRestore();
    }
  });

test("Preserve clear gaps and pitch in repeated assemblies by leaving out an incomplete spring row alone", () => {
  const rows = (springs: { side?: number; end?: number }, rejected: readonly string[]) => {
    const told: string[] = [];
    const expanded = AutoMovieGeometryModel.expandPartGroups(Trampoline.part({ springs }), (finding) => {
      assert.equal(finding.kind, "range");
      told.push(String(finding.segments.at(-1)));
    });
    assert.deepEqual(told, rejected);
    return expanded.lines ?? {};
  };
  const whole = rows({}, []);
  const names = Object.keys(whole);
  const sides = names.filter((name) => /^spring-(left|right)-/.test(name));
  const ends = names.filter((name) => /^spring-(front|back)-/.test(name));
  assert.deepEqual([names.length, sides.length, ends.length], [72, 48, 24]);
  const kept = (names: readonly string[]) => Object.fromEntries(names.map((name) => [name, whole[name]]));
  const both = ["sideSprings", "endSprings"];
  for (const count of [-1, 0, 1, 2.5, NaN, Infinity, 0x100000000]) {
    assert.deepEqual(rows({ side: count }, ["sideSprings"]), kept(ends));
    assert.deepEqual(rows({ end: count }, ["endSprings"]), kept(sides));
    assert.deepEqual(rows({ side: count, end: count }, both), {});
  }
  // Each count could stand alone, and both together are more than an assembly holds.
  assert.deepEqual(rows({ side: 0x7ffffff0, end: 0x7ffffff0 }, both), {});
  assert.equal(Object.keys(rows({ side: 2, end: 2 }, [])).length, 8);
});

test("Preserve clear gaps and pitch in repeated assemblies beside a spring row that the compiler reports", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const compile = (springs: { side?: number; end?: number }) => {
      requireArchetypeFixture(compiler.parts.replace([Part.model("bed", Part.use(Trampoline.part({ springs })))]));
      const result = compiler.model.compile({ target: "part-model", id: "bed" });
      const { model } = result.value!;
      return {
        springs: model.spans.map(({ id }) => id),
        parts: model.parts.filter(({ id }) => !id.startsWith("spring-")),
        sites: model.affordances,
        body: model.properties!,
        told: (result.success ? [] : result.errors).map(({ severity, path, value }) => [severity, path, value]),
      };
    };
    const whole = compile({});
    assert.deepEqual([whole.springs.length, whole.told], [72, []]);
    assert.ok(whole.sites.length > 0 && Math.abs(whole.body.mass - 125) < 1e-9);
    for (const [springs, row, told] of [
      [{ side: 1 }, /^spring-(front|back)-/, [["sideSprings", 1]]],
      [{ side: 2.5 }, /^spring-(front|back)-/, [["sideSprings", 2.5]]],
      [{ end: 0 }, /^spring-(left|right)-/, [["endSprings", 0]]],
      [{ side: -1, end: 0x100000000 }, /^$/, [["sideSprings", -1], ["endSprings", 0x100000000]]],
    ] as const) {
      const partial = compile(springs);
      assert.deepEqual(partial.springs, whole.springs.filter((id) => row.test(id)));
      assert.deepEqual(partial.parts, whole.parts);
      assert.deepEqual(partial.sites, whole.sites);
      assert.deepEqual(partial.body, whole.body);
      assert.deepEqual(partial.told, told.map(([name, value]) =>
        ["error", `$.root.part.groups[${name === "sideSprings" ? 0 : 1}].count.${name}`, value]));
    }
    // A repaired count takes its report away.
    assert.deepEqual(compile({ side: 24 }), whole);
  } finally {
    compiler.close();
  }
});

for (const side of [8, 16])
  test(`Preserve clear gaps and pitch in repeated assemblies: ${side} springs follow each hem`, () => {
    const end = side / 2;
    const sizes = { height: 1, length: 4, width: 2, margin: 0.25, railRadius: 1 / 32 };
    const radius = 1 / 128;
    const literal = Trampoline.part({ ...sizes, springs: { side, end, radius } });
    const bound = Trampoline.part({
      ...sizes, width: { dimension: "across" }, length: { dimension: "along" },
      springs: { side, end, radius: { dimension: "coil" } },
    });
    const fixture = openPartFixture({
      literal,
      bound: Part.use(bound, {
        detail: "high",
        draw: {
          family: "springBed", units: { across: "m", along: "m", coil: "m" },
          fixed: { across: 2, along: 4, coil: radius },
        },
      }),
    });
    try {
      for (const id of ["literal", "bound"]) {
        const source = { target: "part-model", id } as const;
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(source, { tables: ["span"], sites: [] }),
        );
        const publication = requireArchetypeFixture(fixture.compiler.model.compile(source));
        const published = requireArchetypeFixture(
          fixture.compiler.model.prepare(publication, { tables: ["span"], sites: [] }),
        );
        const scene = requireArchetypeFixture(fixture.compiler.model.product(source, { type: "scene" }));
        const springs = scene.parts.filter(({ id }) => id.startsWith("spring-"));
        assert.equal(springs.length, 2 * (side + end));
        const spans = requireArchetypeFixture(fixture.compiler.model.product(source, { type: "lines" }));
        const radii = new Map(spans.map((span) => [span.id, span.radius]));
        assert.equal(spans.length, springs.length);
        assert.equal(radii.size, springs.length);
        for (const spring of springs) assert.equal(radii.get(spring.id), radius);
        for (const [name, n, sign, lateral] of [
          ["left", side, 1, true], ["right", side, -1, true],
          ["front", end, 1, false], ["back", end, -1, false],
        ] as const) {
          const half = lateral ? 1 : 2;
          for (let i = 0; i < n; ++i) {
            const along = (2 * i / (n - 1) - 1) * (lateral ? 2 : 1);
            const line = `spring-${name}-${i + 1}`;
            assert.equal(radii.get(line), radius);
            for (const dip of [0, 0.125, 0.25, 0]) {
              const { span } = requireArchetypeFixture(reader.read({
                type: "span", line, state: { dip: [dip] },
              }));
              assert.deepEqual(requireArchetypeFixture(published.read({
                type: "span", line, state: { dip: [dip] },
              })).span, span);
              const inside = sign * (half - radius);
              const outside = sign * (half + 7 / 32);
              const axis = lateral ? "x" : "z";
              const other = lateral ? "z" : "x";
              assert.ok(Math.abs(span.from[other] - along) < 1e-12);
              assert.ok(Math.abs(span.to[other] - along) < 1e-12);
              assert.equal(span.from[axis], inside);
              assert.equal(span.to[axis], outside);
              assert.equal(span.from.y, 1 - dip);
              assert.equal(span.to.y, 1);
              assert.ok(Math.abs(span.length - AutoMovieGeometryMath.hypot(7 / 32 + radius, dip)) < 1e-12);
            }
          }
        }
      }
    } finally {
      fixture.close();
    }
  });

test("Preserve clear gaps and pitch in repeated assemblies across a width edit and undo", () => {
  const part = Cell.part({
    width: { dimension: "bay" }, height: 2, diameter: 1 / 32,
    spacing: 1 / 8, brace: 1 / 4, mass: 5,
  });
  const use = (bay: number) => Part.use(part, {
    draw: { family: "grille", units: { bay: "m" }, fixed: { bay } },
  });
  // A width of 33/32 m fits eight 1/8 m intervals plus the two half diameters.
  const exact = 33 / 32;
  const fixture = openPartFixture({ panel: use(exact) });
  try {
    for (const [bay, bars] of [
      [exact, 9], [exact - Number.EPSILON, 8], [exact + Number.EPSILON, 9], [exact, 9],
    ] as const) {
      requireArchetypeFixture(fixture.compiler.parts.replace([Part.model("panel", use(bay))]));
      assert.equal(fixture.sites("panel").length, bars);
      assert.ok(Math.abs(fixture.weigh("panel").mass - 5 * bars) < 1e-10);
      assert.equal(fixture.port("panel", `bar${bars}`).at[0], (bars - 1) / 16);
      const extent = fixture.extent("panel");
      assert.equal(extent.max.x - extent.min.x, (bars - 1) / 8 + 1 / 32);
    }
  } finally {
    fixture.close();
  }
});

test("Preserve clear gaps and pitch in repeated assemblies without rebuilding forms for each bar and picket", () => {
  const work = [8, 16].map((count) => {
    let forms = 0;
    let assemblies = 0;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type !== "execute") return;
        if (name === "partModel.forms") ++forms;
        if (name === "partModel.compile") ++assemblies;
      },
    });
    const spacing = 1 / 8;
    const diameter = 1 / 32;
    const inner = (count + 1) * spacing;
    const fence = Barrier.part({ length: inner + 2 * diameter, spacing, tube: diameter });
    const bars = Cell.part({ width: (count - 1) * spacing + diameter, diameter, spacing });
    requireArchetypeFixture(compiler.parts.replace([
      Part.model("fence", Part.use(fence)),
      Part.model("bars", Part.use(bars)),
    ]));
    const grille = { target: "part-model", id: "bars" } as const;
    const reader = requireArchetypeFixture(
      compiler.parts.prepare("bars", {
        ports: Array.from({ length: count }, (_, i) => `bar${i + 1}`),
        controls: [],
      }),
    );
    try {
      const pickets = { target: "part-model", id: "fence" } as const;
      for (let pass = 0; pass < 2; ++pass) {
        const pose = requireArchetypeFixture(reader.pose({}));
        const scene = requireArchetypeFixture(compiler.model.product(pickets, { type: "scene" }));
        const xs = new Map<string, number>();
        for (const part of scene.parts) {
          const key = /\/(picket-\d+)/.exec(part.id)?.[1];
          if (key !== undefined) xs.set(key, part.transform?.translation.x ?? 0);
        }
        assert.equal(xs.size, count);
        for (let i = 1; i <= count; ++i) {
          const x = i * spacing - inner / 2;
          assert.equal(xs.get(`picket-${i}`), x);
          assert.equal(pose.ports[`bar${i}`]!.xyz[0], x);
        }
        assert.equal(requireArchetypeFixture(compiler.model.product(grille, { type: "affordances" })).length, count);
      }
      assert.equal(assemblies, 2);
      assert.ok(forms > 0);
      return forms;
    } finally {
      reader.close();
    }
  });
  assert.equal(work[1], work[0]);
});

test("Preserve clear gaps and pitch in repeated assemblies without preparing each occurrence", () => {
  const leaf = vi.spyOn(Part, "leaf");
  const retained = (part: IAutoMoviePartAssembly): number => {
    let size = 0;
    for (const { part: child } of Object.values(part.uses)) {
      ++size;
      if (child.type === "assembly") size += retained(child);
    }
    return size;
  };
  try {
    for (const count of [8, 16]) {
      leaf.mockClear();
      const barrier = Barrier.part({ length: (count + 1) / 8 + 1 / 16, spacing: 1 / 8, tube: 1 / 32 });
      const bars = Cell.part({ width: (count - 1) / 8 + 1 / 32, diameter: 1 / 32, spacing: 1 / 8 });
      assert.equal(leaf.mock.calls.length, 9);
      assert.ok(retained(barrier) + retained(bars) <= 20);
    }
  } finally {
    leaf.mockRestore();
  }
});

for (const detail of ["low", "high"] as const)
  for (const count of [8, 16]) {
    test(`Preserve clear gaps and pitch in repeated assemblies: ${count} pickets at ${detail}`, () => {
      const tube = 1 / 32;
      const spacing = 1 / 8;
      const inner = (count + 1) * spacing;
      const length = inner + 2 * tube;
      const fixture = openPartFixture({
        bound: Part.use(Barrier.part({
          length: { dimension: "bay" }, tube: { dimension: "edge" }, spacing: { dimension: "step" },
        }), {
          detail,
          draw: {
            family: "fence", units: { bay: "m", edge: "m", step: "m" },
            fixed: { bay: length, edge: tube, step: spacing },
          },
        }),
        literal: Part.use(Barrier.part({ length, tube, spacing }), { detail }),
      });
      try {
        for (const id of ["bound", "literal"]) {
          const scene = requireArchetypeFixture(
            fixture.compiler.model.product({ target: "part-model", id }, { type: "scene" }),
          );
          const rods = new Map<string, number>();
          for (const part of scene.parts) {
            const name = /\/(picket-\d+)/.exec(part.id)?.[1];
            if (name !== undefined) rods.set(name, part.transform?.translation.x ?? 0);
          }
          assert.equal(rods.size, count, rods.size === count ? id : scene.parts.map((p) => p.id).join(", "));
          for (let i = 1; i <= count; ++i)
            assert.equal(rods.get(`picket-${i}`), i * spacing - inner / 2, `${id} picket ${i}`);
          assert.ok(Math.abs(fixture.weigh(id).mass - Barrier.REFERENCE.mass) < 1e-10);
        }
      } finally {
        fixture.close();
      }
    });

    test(`Preserve clear gaps and pitch in repeated assemblies: ${count} bars at ${detail}`, () => {
      const diameter = 1 / 32;
      const spacing = 1 / 8;
      const width = (count - 1) * spacing + diameter + 1 / 64;
      const height = 2;
      const brace = height / count;
      const mass = 5;
      const fixture = openPartFixture({
        bound: Part.use(Cell.part({
          width: { dimension: "bay" }, height: { dimension: "rise" },
          diameter, spacing: { dimension: "step" }, brace: { dimension: "pitch" }, mass,
        }), {
          detail,
          draw: {
            family: "grille", units: { bay: "m", rise: "m", step: "m", pitch: "m" },
            fixed: { bay: width, rise: height, step: spacing, pitch: brace },
          },
        }),
        literal: Part.use(Cell.part({ width, height, diameter, spacing, brace, mass }), { detail }),
      });
      try {
        for (const id of ["bound", "literal"]) {
          assert.equal(fixture.sites(id).length, count);
          assert.ok(Math.abs(fixture.weigh(id).mass - count * mass) < 1e-10);
          const bars = requireArchetypeFixture(
            fixture.compiler.model.product({ target: "part-model", id }, { type: "affordances" }),
          );
          for (const bar of bars) {
            const i = Number(/^bar(\d+)$/.exec(bar.id)?.[1]);
            assert.ok(i >= 1 && i <= count, bar.id);
            assert.equal(bar.frame.translation.x, (i - (count + 1) / 2) * spacing);
            assert.equal(bar.frame.translation.y, height / 2);
          }
          const scene = requireArchetypeFixture(
            fixture.compiler.model.product({ target: "part-model", id }, { type: "scene" }),
          );
          const rows = new Set<string>();
          for (const part of scene.parts) {
            const name = /\/(flat\d+)/.exec(part.id)?.[1];
            if (name !== undefined) rows.add(name);
          }
          assert.equal(rows.size, count, rows.size === count ? id : scene.parts.map((p) => p.id).join(", "));
        }
      } finally {
        fixture.close();
      }
    });
  }

const carton = { width: 0.34, height: 0.28, depth: 0.28, sideHandles: true } as const;
const deck = {
  model: "air13",
  opening: 110,
  margin: 0.008,
  lidThickness: 0.006,
  lidMass: 0.39,
  palmRest: { depth: 0.07, trackpadWidth: 0.1, trackpadDepth: 0.055 },
} as const;
const tote = {
  kind: "tote",
  width: 0.34,
  height: 0.32,
  depth: 0.16,
  handleDrop: 0.18,
  strapDrop: 0.58,
  handleDiameter: 0.025,
  zip: { pullLength: 0.03 },
} as const;
const wrist = {
  wristDiameter: 0.062,
  thickness: 0.002,
  strapWidth: 0.018,
  crownDiameter: 0.007,
  crownSide: "right",
} as const;
const filmed = { cameraDepth: 0.2, lensLength: 0.16, handleLength: 0.25 } as const;
const bell = { diameter: 0.21, window: 0.12, handleDiameter: 0.034 } as const;
const dining = {
  kind: "dining",
  height: 0.9,
  length: 0.8,
  depth: 0.6,
  top: 0.03,
  mass: 20,
} as const;
const conductor = { kind: "baton", radius: 0.004, length: 0.35, tipLength: 0.3 } as const;
const saw = { length: 0.55, blade: 0.42, bladeWidth: 0.1, gripDiameter: 0.028 } as const;
const wiper = {
  width: 0.3,
  length: 1.39,
  shaftDiameter: 0.025,
  upperGripHeight: 1.02,
  lowerGripHeight: 0.75,
} as const;
const disc = {
  kind: "women",
  diameter: 0.181,
  thickness: 0.038,
  flat: 0.052,
  rim: 0.0125,
} as const;
const thrown = {
  kind: "men",
  diameter: 0.12,
  handleDiameter: 0.012,
  handleWidth: 0.11,
  wireDiameter: 0.003,
} as const;
const spear = { kind: "men", cordThickness: 0.003, diameter: 0.028, balance: 0.98 } as const;
const shaver = {
  model: "gilletteMach3",
  width: 0.014,
  headWidth: 0.04,
  headHeight: 0.0224,
  headLength: 0.015,
} as const;
const spade = { width: 0.22, length: 1.12, crossbar: 0.11, shaftDiameter: 0.035 } as const;
const reeled = { length: 2.1, gripDiameter: 0.025, retrieve: 0.75, crank: 0.05 } as const;
const hoe = {
  kind: "hoe",
  length: 1.4,
  width: 0.16,
  bladeHeight: 0.1,
  handleDiameter: 0.03,
} as const;
const nailer = { length: 0.33, gripDiameter: 0.032, headMass: 0.45 } as const;
const driver = {
  length: 0.24,
  blade: 0.13,
  tipLength: 0.008,
  tipThickness: 0.0016,
  gripDiameter: 0.032,
} as const;
const pack = {
  kind: "backpack",
  wear: { strapClearance: 0.12 },
  width: 0.3,
  height: 0.42,
  depth: 0.14,
  handleDiameter: 0.025,
} as const;
const trolley = {
  kind: "suitcase",
  model: "lufthansa",
  pull: "pull100",
  handleDiameter: 0.025,
  hoist: true,
  wheels: { diameter: 0.05, width: 0.02 },
} as const;

/** What the owner of a part changed on purpose, by the names of the old places. */
interface IChanged {
  /** The new name of a place that stays where it was. */
  readonly renamed?: Readonly<Record<string, string>>;

  /** Where the part puts a place that stood elsewhere. */
  readonly corrected?: Readonly<Record<string, ICorrected>>;

  /** Places that only the part has. */
  readonly added?: readonly string[];
}

type Triple = readonly [x: number, y: number, z: number];

/** The frame of a corrected place, worked out from the sizes of the thing. */
interface ICorrected {
  readonly why: string;

  /** Metres. */
  readonly at: Triple;

  /** Unit direction of its `+X`. */
  readonly along: Triple;

  /** Unit direction of its `+Y`, out of the thing. */
  readonly out: Triple;
}

type Moved = readonly [IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IChanged?];

const AXIS = "on the axis of what the hand closes round, not on its surface";
const KEY = "the key stands out by its stroke and goes down flush";
const RIM ="the middle of the rim's thickness, not one edge of it";
const SITS = "the handle stands on the front wall and the strap on the back wall, not over the mouth";
const RING = "+X goes along +Z, as the site is documented";

/** Places that a box of cardboard has like any other vessel, and those of its closed flaps. */
const VESSEL = ["inside", "mouth", "rest"] as const;
const FLAPS = ["backFlapEdge", "frontFlapEdge", "leftFlapEdge", "rightFlapEdge", "seamLine"] as const;

const [X, Y, Z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const satisfies readonly Triple[];

function placed(why: string, at: Triple, along: Triple, out: Triple): ICorrected {
  return { why, at, along, out };
}

/** Each thing whose users have gone from the old factory to the part, made both ways. */
const MOVED: Readonly<Record<string, () => Moved>> = {
  phone: () => [
    Phone.create({ location, model: "iphone16" }),
    Phone.part({ model: "iphone16" }),
    { corrected: { sideButtonPush: placed(KEY, [0.0358 + 0.08 * 0.0078, 0.68 * 0.1476, 0], Y, X) } },
  ],
  tablet: () => [
    Tablet.create({ location, model: "wifi" }),
    Tablet.part({ model: "wifi" }),
    { corrected: { topButtonPush: placed(KEY, [0.36 * 0.1795, 0.2486 + 0.08 * 0.007, 0], X, Y) } },
  ],
  camera: () => [
    Camera.create({ location, model: "grIII" }),
    Camera.part({ model: "grIII" }),
    { added: ["button"] },
  ],
  laptop: () => [
    Laptop.create({ location, ...deck }),
    Laptop.part(deck),
    { added: ["powerButton"] },
  ],
  keyboard: () => [
    DesktopKeyboard.create({ location, model: "touchId", margin: 0.008 }),
    DesktopKeyboard.part({ model: "touchId", margin: 0.008 }),
  ],
  mouse: () => [
    ComputerMouse.create({ location, kind: "mouse", ...ComputerMouse.REFERENCE.mouse }),
    ComputerMouse.part({ kind: "mouse" }),
    {
      corrected: { grip: placed(AXIS, [0, 0.036 / 2, -0.1 * 0.11], Z, Y) },
      added: ["leftButton", "rightButton", "scrollWheel"],
    },
  ],
  stylus: () => [Stylus.create({ location, ...Stylus.REFERENCE }, 1), Stylus.part()],
  eraser: () => [
    PresentationTools.create({
      location,
      kind: "boardEraser",
      ...PresentationTools.REFERENCE.boardEraser,
    }),
    PresentationTools.part({ kind: "boardEraser" }),
  ],
  pointer: () => [
    PresentationTools.create({
      location,
      kind: "laserPointer",
      ...PresentationTools.REFERENCE.laserPointer,
    }),
    PresentationTools.part({ kind: "laserPointer" }),
  ],
  terminal: () => [
    PaymentHardware.create({
      location,
      kind: "cardTerminal",
      ...PaymentHardware.REFERENCE.cardTerminal,
    }),
    PaymentHardware.part({ kind: "cardTerminal" }),
    {
      corrected: { grip: placed(AXIS, [0, 0.035 / 2, 0], Z, [0, -1, 0]) },
      added: [
        ...Array.from({ length: 10 }, (_, digit) => `pin${digit}`), "pinCancel", "pinEnter",
      ],
    },
  ],
  card: () => [
    PaymentHardware.create({
      location,
      kind: "paymentCard",
      ...PaymentHardware.REFERENCE.paymentCard,
    }),
    PaymentHardware.part({ kind: "paymentCard" }),
  ],
  earbudCase: () => [
    Earbuds.create({ location, kind: "chargingCase", ...Earbuds.REFERENCE.chargingCase }),
    Earbuds.part({ kind: "chargingCase" }),
  ],
  leftBud: () => [
    Earbuds.create({ location, kind: "earbud", side: "left", ...Earbuds.REFERENCE.earbud }),
    Earbuds.part({ kind: "earbud", side: "left" }),
  ],
  rightBud: () => [
    Earbuds.create({ location, kind: "earbud", side: "right", ...Earbuds.REFERENCE.earbud }),
    Earbuds.part({ kind: "earbud", side: "right" }),
  ],
  headphones: () => [
    Headphones.create({ location, kind: "overEar", ...Headphones.REFERENCE.overEar }),
    Headphones.part({ kind: "overEar" }),
    {
      corrected: {
        // Half the width, a pad of a quarter of the cup's 0.09 and half its depth.
        leftCup: placed(AXIS, [0.075 + 0.0225 + 0.015, 0.045, 0], Y, X),
        rightCup: placed(AXIS, [-(0.075 + 0.0225 + 0.015), 0.045, 0], Y, [-1, 0, 0]),
      },
    },
  ],
  watch: () => [Watch.create({ location, ...wrist }, 1), Watch.part(wrist)],
  selfieStick: () => [
    SelfieStick.create({ location, ...SelfieStick.REFERENCE }),
    SelfieStick.part(),
  ],
  clapperboard: () => [
    Gear.create({ location, kind: "clapperboard", ...Gear.REFERENCE.clapperboard }),
    Gear.part({ kind: "clapperboard" }),
    {
      corrected: {
        // Half the thickness of 0.008 inside the edge of the slate and of the upper stick.
        slateGrip: placed(AXIS, [-0.14 + 0.004, 0.11, 0], Y, [-1, 0, 0]),
        stickGrip: placed(AXIS, [0.7 * 0.14, 0.22 + 2 * 0.035 - 0.004, 0], X, Y),
      },
    },
  ],
  boomPole: () => [
    Gear.create({ location, kind: "boomPole", ...Gear.REFERENCE.boomPole }),
    Gear.part({ kind: "boomPole" }),
  ],
  cameraRig: () => [
    Gear.create({
      location,
      kind: "tripodCameraRig",
      ...Gear.REFERENCE.tripodCameraRig,
      ...filmed,
    }),
    Gear.part({ kind: "tripodCameraRig", ...filmed }),
    {
      corrected: {
        // The handle falls by 0.12 over its 0.25, and its sleeve has its middle at 0.811 of it.
        panGrip: placed(
          "+X runs up the handle to the camera, as on the boom pole",
          [0.08 - 0.015, 1.25 + 0.06 * 1.85 - 0.811 * 0.12, -(0.1 + 0.811 * 0.25)],
          [0, 0.12 / Math.hypot(0.12, 0.25), 0.25 / Math.hypot(0.12, 0.25)],
          [0, 0.25 / Math.hypot(0.12, 0.25), -0.12 / Math.hypot(0.12, 0.25)],
        ),
      },
      added: ["foot0", "foot1", "foot2"],
    },
  ],
  carton: () => [
    Box.create({ location, mass: 6, ...carton }, 1),
    Box.part(carton),
    { added: [...VESSEL, ...FLAPS] },
  ],
  openCarton: () => {
    const [sizes, flaps] = [
      { width: 0.36, height: 0.2, depth: 0.26 },
      { board: 0.004, minorReach: 0.12 },
    ];
    return [
      Box.create({ location, mass: 0.35, ...sizes, flaps }),
      Box.part({ kg: 0.35, ...sizes, ...flaps }),
      { added: VESSEL },
    ];
  },
  plainCarton: () => {
    const sizes = { width: 0.3, height: 0.22, depth: 0.26 };
    return [
      Box.create({ location, mass: 2, ...sizes }, 1),
      Box.part({ kg: 2, ...sizes }),
      { added: [...VESSEL, ...FLAPS] },
    ];
  },
  tote: () => [
    Bag.create({ location, mass: 0.6, ...tote }, 1),
    Bag.part(tote),
    {
      corrected: {
        // Each wall has its middle 0.077 from that of the bag, and each bar lies half its
        // thickness of 0.025 under its drop.
        grip: placed(SITS, [0, 0.32 + 0.18 - 0.0125, 0.077], X, Y),
        strapGrip: placed(SITS, [0, 0.32 + 0.58 - 0.0125, -0.077], X, Y),
        leftHandleFoot: placed(SITS, [0.2 * 0.34, 0.32, 0.077], X, Y),
        rightHandleFoot: placed(SITS, [-0.2 * 0.34, 0.32, 0.077], X, Y),
        leftStrapFoot: placed(SITS, [0.15 * 0.34, 0.32, -0.077], X, Y),
        rightStrapFoot: placed(SITS, [-0.15 * 0.34, 0.32, -0.077], X, Y),
        mouth: placed(
          "it looks out of the bag, as the mouth of any other vessel", [0, 0.32, 0], X, Y,
        ),
      },
      added: ["rest"],
    },
  ],
  chest: () => [
    DrawerUnit.create({ location, kind: "chest", model: "3832-E12", mass: 35, height: 0.9 }, 1),
    DrawerUnit.part({ kind: "chest", model: "3832-E12", mass: 35, height: 0.9 }),
  ],
  counter: () => [
    RetailCheckout.create({
      location,
      kind: "checkoutCounter",
      ...RetailCheckout.REFERENCE.checkoutCounter,
    }),
    RetailCheckout.part({ kind: "checkoutCounter" }),
  ],
  scanner: () => [
    RetailCheckout.create({
      location,
      kind: "barcodeScanner",
      ...RetailCheckout.REFERENCE.barcodeScanner,
    }),
    RetailCheckout.part({ kind: "barcodeScanner" }),
  ],
  basketball: () => ball("basketball", { circumference: 0.76 }),
  football: () => ball("football", { circumference: 0.69 }),
  golfBall: () => ball("golf"),
  tennisBall: () => ball("tennis", { diameter: 0.067 }),
  puck: () => ball("puck"),
  kettlebell: () => [Kettlebell.create({ location, ...bell }, 1), Kettlebell.part(bell)],
  cup: () => [
    Drinkware.create({ location, kind: "cup" }),
    Drinkware.part({ kind: "cup" }),
    {
      corrected: {
        body: placed(
          "the middle of the outside that a hand closes on, floor included",
          [0, 0.055 / 2, 0], Y, [-1, 0, 0],
        ),
        // The wall leans from 0.03 to 0.045, so it stands at 0.0375 halfway up.
        grip: placed(
          "the opening of the handle is measured from the wall at its height, not from the rim",
          [0.0375 + 0.026 + 0.0045, 0.055 / 2, 0], Y, X,
        ),
        lip: placed(RIM, [0, 0.055, 0.045 - 0.003 / 2], X, Y),
      },
      added: ["edge", "inside", "leftGrip", "mouth", "rest", "rightGrip"],
    },
  ],
  pouringCup: () => [
    PourVessel.create({ location, kind: "cup", model: "smartCoffee" }, 1),
    PourVessel.part({ kind: "cup", model: "smartCoffee" }),
    {
      corrected: { lip: placed(RIM, [0, 0.055, 0.045 - 0.0045 / 2], X, Y) },
      added: ["edge", "inside", "leftGrip", "rest", "rightGrip"],
    },
  ],
  diningTable: () => [Table.create({ location, ...dining }, 1), Table.part(dining)],
  workbench: () => [
    Table.create({ location, kind: "workbench", height: 0.92, mass: 52 }, 1),
    Table.part({ kind: "workbench", height: 0.92, mass: 52 }),
  ],
  paintbrush: () => craftTool("paintbrush"),
  loopTool: () => craftTool("loopTool"),
  knittingNeedle: () => craftTool("knittingNeedle"),
  conductorBaton: () => [
    CraftTool.create({ location, mass: 0.015, ...conductor }),
    CraftTool.part(conductor),
  ],
  board: () => {
    const { mass, ...sizes } = WoodStock.REFERENCE.board;
    return [
      WoodStock.create({ location, kind: "board", ...sizes, mass, hold: 0.6 }),
      WoodStock.part({ kind: "board", ...sizes, hold: 0.6 }),
    ];
  },
  sawhorse: () => [
    WoodStock.create({ location, kind: "sawhorse", ...WoodStock.REFERENCE.sawhorse }),
    WoodStock.part({ kind: "sawhorse" }),
    {
      corrected: {
        beamGrip: placed(
          "on the axis of the beam, as the grip of any other bar", [0, 0.62 - 0.045 / 2, 0], X, Y,
        ),
      },
    },
  ],
  handSaw: () => [HandSaw.create({ location, mass: 0.45, ...saw }), HandSaw.part(saw)],
  sandingBlock: () => [
    WoodworkingTool.create({
      location,
      kind: "sandingBlock",
      ...WoodworkingTool.REFERENCE.sandingBlock,
    }),
    WoodworkingTool.part({ kind: "sandingBlock" }),
  ],
  measuringTape: () => [
    WoodworkingTool.create({
      location,
      kind: "measuringTape",
      ...WoodworkingTool.REFERENCE.measuringTape,
    }),
    WoodworkingTool.part({ kind: "measuringTape" }),
  ],
  mop: () => [Mop.create({ location, mass: 0.7, ...wiper }), Mop.part(wiper)],
  broom: () => [Broom.create({ location, mass: 0.7, ...wiper }), Broom.part(wiper)],
  counterTop: () => {
    const sizes = { height: 0.95, length: 0.24, depth: 0.24, mass: 20 };
    return [
      Table.create({ location, kind: "counter", ...sizes }),
      Table.part({ kind: "counter", ...sizes }),
    ];
  },
  sideDrum: () => [SideDrum.create({ location }, 1), SideDrum.part()],
  drumKit: () => [
    DrumKit.create({ location, ...DrumKit.REFERENCE }),
    DrumKit.part(),
    { added: ["beaterFace"] },
  ],
  cymbal: () => [Cymbal.create({ location, ...Cymbal.REFERENCE, height: 1 }), Cymbal.part({ height: 1 })],
  drumstick: () => [Drumstick.create({ location, ...Drumstick.REFERENCE }), Drumstick.part()],
  vase: () => [
    Vase.create({ location, diameter: 0.155, height: 0.3, mass: 1.2 }, 1),
    Vase.part({ diameter: 0.155, height: 0.3 }),
    { added: ["leftGrip", "mouth", "rest", "rightGrip"] },
  ],
  discus: () => [Discus.create({ location, ...disc }), Discus.part(disc)],
  golfTee: () => [
    GolfTee.create({ location, height: 0.0214, density: 600 }, 1),
    GolfTee.part({ height: 0.0214, densityKgPerM3: 600 }),
    { renamed: { seat: "mount" }, added: ["seat"] },
  ],
  hammerThrow: () => [
    HammerThrow.create({ location, ...thrown }, 1),
    HammerThrow.part(thrown),
    { added: ["tip"] },
  ],
  javelin: () => [Javelin.create({ location, ...spear }, 1), Javelin.part(spear)],
  relayBaton: () => [
    RelayBaton.create({ location, mass: 0.05 }, 1),
    RelayBaton.part(),
    { renamed: { front: "frontTip", back: "backTip" }, added: ["front", "back"] },
  ],
  razor: () => [ShavingRazor.create({ location, ...shaver }), ShavingRazor.part(shaver)],
  tableKnife: () => [
    TableKnife.create({ location, model: "eichenlaub", gripDiameter: 0.0095 }, 1),
    TableKnife.part({ model: "eichenlaub", gripDiameter: 0.0095 }),
  ],
  shovel: () => [Shovel.create({ location, mass: 2.3, ...spade }, 1), Shovel.part(spade)],
  spinningRod: () => [
    SpinningRod.create({ location, mass: 0.4, maximumLength: 2.4, ...reeled }, 1),
    SpinningRod.part(reeled),
  ],
  hoe: () => [Rake.create({ location, mass: 1.2, ...hoe }), Rake.part(hoe)],
  hammer: () => [Hammer.create({ location, mass: 0.7, ...nailer }), Hammer.part(nailer)],
  screwdriver: () => [
    Screwdriver.create({ location, mass: 0.14, ...driver }),
    Screwdriver.part(driver),
  ],
  scissors: () => [
    Scissors.create({ location }),
    Scissors.part(),
    {
      corrected: {
        // Shut, a ring of radius 0.015 ends 0.2032 behind the tips of blades of 0.1.
        fingerRing: placed(RING, [0.015, -0.001, 0.1 - 0.2032 + 0.015], Z, Y),
        thumbRing: placed(RING, [-0.015, 0.001, 0.1 - 0.2032 + 0.015], Z, Y),
      },
    },
  ],
  backpack: () => [
    Bag.create({ location, mass: 0.8, ...pack }, 1),
    Bag.part(pack),
    { added: ["mouth", "rest"] },
  ],
  suitcase: () => [
    Bag.create({ location, mass: 2.5, ...trolley }, 1),
    Bag.part(trolley),
    { added: ["leftWheel", "mouth", "rest", "rightWheel"] },
  ],
};

/** A size that the rule leaves open is stated, for a seed draws the old one. */
function ball(
  kind: Ball.Kind,
  size: { readonly diameter?: number; readonly circumference?: number } = {},
): Moved {
  return [Ball.create({ location, kind, ...size }, 1), Ball.part({ kind, ...size })];
}

function craftTool(kind: CraftTool.Kind): Moved {
  return [CraftTool.create({ location, kind }), CraftTool.part({ kind })];
}

// A user that goes over to the part reaches for the same place, so a name alone is not enough.
test.each(Object.keys(MOVED))("the part keeps the places of the old %s", (name): void => {
  const [old, part, changed] = MOVED[name]!();
  assert.deepEqual(
    comparePlaces(places(old), places(Part.model(name, Part.use(part))), changed),
    [],
  );
});

test("reports an extra, doubled or misplaced site", (): void => {
  const [old, part, changed] = MOVED["mouse"]!();
  const before = places(old);
  const after = places(Part.model("mouse", Part.use(part)));
  assert.deepEqual(comparePlaces(before, after, changed), []);
  const grip = after.find(({ id }) => id === "grip")!;
  const moved: IAutoMovieModelPlace = {
    ...grip,
    frame: {
      ...grip.frame,
      translation: { ...grip.frame.translation, x: grip.frame.translation.x + 1 },
    },
  };
  // The old place differs from the corrected one too, but not by a metre.
  assert.match(
    comparePlaces(before, after.map((place) => (place === grip ? moved : place)), changed).join(),
    /^grip is 1000\.00 mm off and turned by 0\.0, at \[1,/,
  );
  assert.deepEqual(comparePlaces(before, [...after, grip], changed), ["grip stands 2 times and not 1"]);
  assert.deepEqual(
    comparePlaces(before, [...after, { ...grip, id: "spare" }], changed),
    ["spare stands 1 times and not 0"],
  );
  assert.deepEqual(
    comparePlaces(before, after.filter((place) => place !== grip), changed),
    ["grip stands 0 times and not 1"],
  );
});

/** List each place that does not stand as often or not where the old thing and its changes put it. */
function comparePlaces(
  old: readonly IAutoMovieModelPlace[],
  part: readonly IAutoMovieModelPlace[],
  { renamed = {}, corrected = {}, added = [] }: IChanged = {},
): readonly string[] {
  // A joint is a control of a part, and no place.
  const [before, after] = [old, part].map((list) => list.filter((place) => !("kind" in place)));
  const nameOf = (id: string): string => renamed[id] ?? id;
  const expected: readonly string[] = [...before!.map(({ id }) => nameOf(id)), ...added];
  const actual: readonly string[] = after!.map(({ id }) => id);
  const often = (names: readonly string[], id: string): number =>
    names.filter((name) => name === id).length;
  const found: string[] = [...new Set([...expected, ...actual])]
    .filter((id) => often(actual, id) !== often(expected, id))
    .map((id) => `${id} stands ${often(actual, id)} times and not ${often(expected, id)}`);

  for (const id of Object.keys(corrected))
    if (!before!.some((place) => place.id === id)) found.push(`${id} is corrected and no old place`);
  for (const place of before!) {
    const kept = after!.find(({ id }) => id === nameOf(place.id));
    if (kept === undefined) continue;
    const change = corrected[place.id];
    const miss = missed(change === undefined ? place.frame : frameOf(change), kept.frame);
    if (miss !== null) found.push(`${place.id} is ${miss}`);
    // A recorded correction that no longer shows is a stale record.
    if (change !== undefined && missed(place.frame, kept.frame) === null)
      found.push(`${place.id} stands where the old one stood`);
  }
  return found;
}

type Frame = IAutoMovieModelPlace["frame"];

/** How far a frame is from another one, or `null` where both are one. */
function missed(from: Frame, to: Frame): string | null {
  const off: number = AutoMovieGeometryMath.hypot(
    to.translation.x - from.translation.x,
    to.translation.y - from.translation.y,
    to.translation.z - from.translation.z,
  );
  const turned: number = angle(from.rotation, to.rotation);
  if (off <= DISTANCE && turned <= ANGLE) return null;
  const axis = (x: number, y: number) =>
    Object.values(AutoMovieGeometryQuaternion.rotateVector(to.rotation, { x, y, z: 0 }))
      .map((n) => Number(n.toFixed(6)));
  const at = Object.values(to.translation).map((n) => Number(n.toFixed(7)));
  return (
    `${(off * 1000).toFixed(2)} mm off and turned by ${turned.toFixed(1)}, ` +
    `at [${at.join(", ")}] along [${axis(1, 0).join(", ")}] out [${axis(0, 1).join(", ")}]`
  );
}

function frameOf({ at: [x, y, z], along, out }: ICorrected): Frame {
  const vector = ([vx, vy, vz]: Triple) => ({ x: vx, y: vy, z: vz });
  const [a, b] = [vector(along), vector(out)];
  return {
    translation: { x, y, z },
    rotation: AutoMovieGeometryMath.quaternionFromBasis(a, b, {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    }),
    scale: { x: 1, y: 1, z: 1 },
  };
}

test("hammerThrow part preserves both head at sphere centre and tip on the floor", (): void => {
  const byId = new Map(
    places(Part.model("hammerThrow-sites", Part.use(HammerThrow.part(thrown)))).map(
      (place) => [place.id, place],
    ),
  );
  const head = byId.get("head");
  const tip = byId.get("tip");
  assert.ok(head !== undefined, "missing head site");
  assert.ok(tip !== undefined, "missing tip site");
  assert.ok(Math.abs(tip.frame.translation.y) <= DISTANCE, `tip y=${tip.frame.translation.y}`);
  assert.ok(
    Math.abs(head.frame.translation.y - thrown.diameter / 2) <= DISTANCE,
    `head y=${head.frame.translation.y}`,
  );
  assert.ok(Math.abs(head.frame.translation.x) <= DISTANCE && Math.abs(head.frame.translation.z) <= DISTANCE);
  assert.ok(Math.abs(tip.frame.translation.x) <= DISTANCE && Math.abs(tip.frame.translation.z) <= DISTANCE);
});

/** Metres and degrees within which both ways put a place, for the rounding of both. */
const DISTANCE = 1e-6;
const ANGLE = 1e-3;

function places(
  declaration: IAutoMovieModelDeclaration | IAutoMoviePartModel,
): readonly IAutoMovieModelPlace[] {
  return requireArchetypeFixture(
    archetypeFamilyCompiler.model.product(declaration, { type: "affordances" }),
  );
}

type Rotation = IAutoMovieModelPlace["frame"]["rotation"];

/** Degrees between two turns. */
function angle(a: Rotation, b: Rotation): number {
  // The vector part of `a` undone by `b`; a dot product near one loses small angles.
  const x: number = a.w * b.x - b.w * a.x - (a.y * b.z - a.z * b.y);
  const y: number = a.w * b.y - b.w * a.y - (a.z * b.x - a.x * b.z);
  const z: number = a.w * b.z - b.w * a.z - (a.x * b.y - a.y * b.x);
  const w: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  return (2 * AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(x, y, z), Math.abs(w)) * 180) / Math.PI;
}
