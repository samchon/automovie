import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

const finish = { case: "#852642", pulls: "#23a278", front: "#674022" };

function cabinet(params: AutoMovieArchetypeStorage.IParams) {
  const make = (detail: "low" | "high") => AutoMovieArchetypeStorage.create({ ...params, detail }, 23);
  const low = make("low");
  const high = make("high");
  assertArchetypeDetail(low, high);
  const piece = prepareArchetype(high);
  assertNear(Object.values(piece.model.masses).reduce((sum, mass) => sum + mass, 0), params.mass!, "empty mass");
  for (const color of Object.values(params.colors ?? {}))
    assert.ok(piece.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
  return piece;
}

test("the wardrobe and locker producers put their pulls on the moving leaves", () => {
  const wardrobe = { kind: "wardrobe", model: "CLIP top 110", height: 2, mass: 70, colors: finish } as const;
  const locker = { kind: "locker", model: "12x18", mass: 35, colors: finish } as const;
  const pair = prepareArchetype(AutoMovieArchetypeStorage.PRODUCERS.wardrobe(wardrobe, 23));
  const single = prepareArchetype(AutoMovieArchetypeStorage.PRODUCERS.locker(locker, 23));
  const wardrobeHigh = cabinet(wardrobe);
  const lockerHigh = cabinet(locker);
  assertNear(single.site("shelf1").y, 54 * 0.0254, "hat shelf above the feet");
  for (const [hinge, site, sign, stop, half, depth] of [
    ["leftDoor", "leftPull", 1, 110, 0.6, 0.3],
    ["rightDoor", "rightPull", -1, 110, 0.6, 0.3],
    ["door", "doorPull", -1, 120, 6 * 0.0254, 9 * 0.0254],
  ] as const) {
    const reach = (hinge === "door" ? 2 * half : half) - 0.04;
    for (const angle of [0, stop / 2, stop]) {
      const a = angle * Math.PI / 180;
      const state = { [hinge]: [angle] };
      const pull = hinge === "door" ? single.site("doorPull", state) : pair.site(site, state);
      const high = (hinge === "door" ? lockerHigh : wardrobeHigh).site(site, state);
      assert.deepEqual(high, pull);
      assertNear(pull.x, sign * (half - reach * Math.cos(a) + 0.036 * Math.sin(a)), site);
      assertNear(pull.y, 1.0425, site);
      assertNear(pull.z, depth + reach * Math.sin(a) + 0.036 * Math.cos(a), site);
    }
  }
});

test("the chest and filing cabinet producers move only the selected drawer", () => {
  const chest = {
    kind: "chest", model: "3832-E16", mass: 35, height: 0.9, drawers: 2, colors: finish,
  } as const;
  const files = {
    kind: "filingCabinet", mass: 50, width: 0.381, depth: 0.635, height: 1.3208, travel: 0.5969,
    drawers: 4, colors: finish,
  } as const;
  for (const [params, model, travel] of [
    [chest, AutoMovieArchetypeStorage.PRODUCERS.chest(chest, 23), 16 * 0.0254],
    [files, AutoMovieArchetypeStorage.PRODUCERS.filingCabinet(files, 23), files.travel],
  ] as const) {
    const original = prepareArchetype(model);
    const high = cabinet(params);
    for (let i = 1; i <= params.drawers; ++i) {
      const id = `pull${i}` as const;
      const other = i === 1 ? "pull2" : "pull1";
      const closed = original.site(id);
      assertNear(closed.y, (i - 0.5) * params.height / params.drawers, id);
      for (const slide of [0, travel / 2, travel]) {
        const state = { [`drawer${i}`]: [slide] };
        const at = original.site(id, state);
        assertNear(at.z - closed.z, slide, id);
        assert.deepEqual(high.site(id, state), at);
        assert.deepEqual(original.site(other, state), original.site(other));
      }
    }
    assert.equal(high.model.affordances.filter(({ id }) => /^pull\d+$/.test(id)).length, params.drawers);
  }
});

test("the bookcase producer divides its clear height above the plinth", () => {
  const params = { height: 1.06, shelves: 3, mass: 20, colors: { case: finish.case } };
  const shelves = prepareArchetype(AutoMovieArchetypeStorage.PRODUCERS.bookcase(params, 23));
  const high = cabinet({ ...params, kind: "bookcase" });
  for (const i of [1, 2, 3] as const) {
    const id = `shelf${i}` as const;
    const at = shelves.site(id);
    assertNear(at.y, 0.14 + (i - 1) * 0.92 / 3, id);
    assert.deepEqual(high.site(id), at);
  }
  assertNear(shelves.site("top").y, params.height, "top");
  assert.ok(!high.model.affordances.some(({ id }) => id === "shelf4"));
});

test("a chest replacement front keeps the selected slide, stop and mass", () => {
  const sizes = { kind: "chest", model: "3832-E12", drawers: 2, height: 0.9, mass: 35 } as const;
  const plain = AutoMovieArchetypeStorage.part(sizes);
  const custom = AutoMovieArchetypeStorage.part({ ...sizes, drawings: {
    "drawer1-front": { type: "bevel", width: 0.73, height: 0.43, depth: 0.02, inset: 0.004 },
  } });
  const fixture = openPartFixture({ stock: { part: plain, detail: "high" }, custom: { part: custom, detail: "high" } });
  try {
    const front = (id: string) => {
      const ref = { target: "part-model", id } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const piece = scene.parts.find((item) => item.id.includes("drawer1-front"));
      assert.ok(piece);
      return piece.geometry;
    };
    assert.notDeepEqual(front("stock"), front("custom"));
    assert.deepEqual(fixture.weigh("stock"), fixture.weigh("custom"));
    assertNear(fixture.weigh("custom").mass, 35, "chest");
    const stop = 12 * 0.0254;
    for (const drawer1 of [0, stop / 2, stop]) {
      const at = fixture.port("custom", "pull1", { drawer1 });
      assert.deepEqual(at, fixture.port("stock", "pull1", { drawer1 }));
      assertNear(at.at[2], 0.261 + drawer1, "moving pull");
      assert.deepEqual(fixture.port("custom", "pull2", { drawer1 }), fixture.port("custom", "pull2"));
    }
  } finally {
    fixture.close();
  }
  readPart(custom, (chest) => {
    const stop = 12 * 0.0254;
    for (const drawer of [stop / 2, stop])
      assertNear(chest.follows("slide1", "drawer1", drawer), drawer / 2, "middle rail");
    chest.refuses({ drawer1: stop + 0.001 });
    chest.rejectsDrive({ slide1: 0.01 });
  });
});
