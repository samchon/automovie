import assert from "node:assert/strict";
import { test } from "vitest";

import { WATERCRAFT_INPUTS } from "../../../executable/cases/internal/WATERCRAFT_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireStatedFaults } from "../../../executable/cases/internal/requireStatedFaults";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeUnits as Units } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBoat as Boat } from "./AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe as Canoe } from "./AutoMovieArchetypeCanoe";
import { AutoMovieArchetypePullingBoat as PullingBoat } from "./AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat as Rowboat } from "./AutoMovieArchetypeRowboat";

const hulls = {
  canoe: { model: "prospector16", layup: "fiberglass" },
  rowboat: { model: "thamesSkiff", measurements: WATERCRAFT_INPUTS.boatMeasurements },
  launch: { thwarts: 5 },
} as const;

for (const kind of Boat.KINDS)
  test(`the named ${kind} preserves the boat's seed, hull and moving fittings at either detail`, () => {
    const make = (detail?: "low" | "high") => {
      const mode = detail === undefined ? {} : { detail };
      const options = { ...hulls[kind], ...mode };
      const named = kind === "canoe"
        ? Canoe.create({ ...hulls.canoe, ...mode }, 7)
        : kind === "rowboat"
          ? Rowboat.create({ ...hulls.rowboat, ...mode }, 7)
          : PullingBoat.create({ ...hulls.launch, ...mode }, 7);
      const registered = kind === "canoe"
        ? Boat.PRODUCERS.canoe({ ...hulls.canoe, ...mode }, 7)
        : kind === "rowboat"
          ? Boat.PRODUCERS.rowboat({ ...hulls.rowboat, ...mode }, 7)
          : Boat.PRODUCERS.launch({ ...hulls.launch, ...mode }, 7);
      assert.deepEqual(registered, named);
      assert.deepEqual(named, Boat.create({ ...options, kind }, 7));
      assert.equal(named.draw.seed, 7);
      return named;
    };
    const low = make("low");
    assert.deepEqual(make(), low);
    const { detailed, dimensions } = assertArchetypeDetail(
      low, make("high"), kind === "rowboat" ? [{ leftFeather: [45] }, { leftFeather: [90] }] : [],
    );
    for (const side of ["side-left", "side-right"]) {
      let aft = Infinity;
      let fore = -Infinity;
      for (const { geometry, name } of detailed) {
        if (name !== side) continue;
        assert.ok(geometry.type === "mesh");
        for (let i = 2; i < geometry.mesh.positions.length; i += 3) {
          aft = Math.min(aft, geometry.mesh.positions[i]!);
          fore = Math.max(fore, geometry.mesh.positions[i]!);
        }
      }
      assert.ok(Math.abs(fore - aft - dimensions.length!) <= 1e-12, side);
    }
  });

test("the Prospector model carries the mass stated for each layup", () => {
  for (const [layup, pounds] of [["fiberglass", 64], ["aramidLite", 44]] as const) {
    const model = compiler.model.compile(Canoe.create({ model: "prospector16", layup }, 7));
    assert.ok(model.success, layup);
    assert.ok(Math.abs(model.value.model.properties!.mass - pounds * Units.POUND) <= 1e-12, layup);
  }
});

test("each named boat reports its own invalid measurement", () => {
  for (const [key, declaration] of [
    ["seatHeight", Canoe.create({ ...hulls.canoe, seatHeight: -1 }, 7)],
    ["draft", Rowboat.create({ model: "whitehall17", draft: -1 }, 7)],
    ["length", PullingBoat.create({ ...hulls.launch, length: -1 }, 7)],
  ] as const) {
    const faults = requireStatedFaults(compiler.model.compile(declaration), key);
    assert.ok(faults.some(({ segments, value }) => segments.includes(key) && value === -1), key);
  }
});

test("a canoe selects its mass from the stated layup", (): void => {
  const fixture = openPartFixture({
    fiberglass: Canoe.part({ model: "prospector16", layup: "fiberglass" }),
    aramidLite: Canoe.part({ model: "prospector16", layup: "aramidLite" }),
  });
  try {
    assert.ok(fixture.weigh("aramidLite").mass < fixture.weigh("fiberglass").mass);
  } finally {
    fixture.close();
  }
});

for (const kind of ["canoe", "rowboat", "launch"] as const)
  test(`strakes meet the two ends without moving the seats or oars (${kind})`, (): void => {
    const part = Boat.part({ kind });
    assertPartDetail(part, {
      ports: kind === "rowboat" ? ["bow", "stern", "leftGrip"] : ["bow", "stern"],
      state: kind === "rowboat" ? { leftFeather: 45 } : {},
      label: `boat-${kind}`,
    });
    if (kind === "rowboat") {
      assertPartDetail(part, {
        ports: ["bow", "stern", "leftGrip"],
        state: { leftFeather: 90 },
        label: "boat-rowboat-90",
      });
    }
    readPart(part, (boat) => {
      const bow = boat.port("bow").at[2];
      const stern = boat.port("stern").at[2];
      assert.ok(bow - stern > 2, `${kind}: bow ahead of stern`);
    });
  });
