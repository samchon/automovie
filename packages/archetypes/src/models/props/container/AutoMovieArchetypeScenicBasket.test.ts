import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeScenicBasket } from "../../../index";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { drawnPoints } from "../../../internal/test/archetypes/drawnPoints";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readObjects } from "../../../internal/test/parts/readObjects";

const basket = (piece?: AutoMovieArchetypeScenicBasket.Piece) =>
  AutoMovieArchetypeScenicBasket.part({
    kind: "coilBasket",
    diameter: 0.4,
    height: 0.4,
    kg: 1,
    ...(piece === undefined ? {} : { piece }),
  });

describe("AutoMovieArchetypeScenicBasket", () => {
  test("only the assembled coil basket carries the moving lid and its travel", () => {
    const sizes = { ...AutoMovieArchetypeScenicBasket.REFERENCE, kind: "coilBasket" } as const;
    const whole = prepareArchetype(AutoMovieArchetypeScenicBasket.create({
      ...sizes, build: { coils: 5, foot: 0.25, floor: 0.2, lid: 0.1, lift: 0.3 },
    }));
    for (const lid of [0, 0.06, 0.12]) {
      assertNear(whole.site("top", { lid: [lid] }).y, 0.4 + lid, "lid top");
      assertNear(whole.site("inside", { lid: [lid] }).y, 0.02, "stationary floor");
    }
    const separate = AutoMovieArchetypeScenicBasket.create({
      ...sizes, piece: "lid", build: { coils: -1, lid: 0.1 },
    });
    assert.ok(!Object.hasOwn(separate.draw.limits ?? {}, "coils"));
    assert.deepEqual(separate, AutoMovieArchetypeScenicBasket.create({
      ...sizes, piece: "lid", build: { lid: 0.1 },
    }));
    const lid = prepareArchetype(separate);
    assert.deepEqual(lid.model.affordances.map(({ id }) => id).sort(), ["lidGrip", "seat", "top"]);
    assertNear(lid.site("top").y - lid.site("seat").y, 0.04, "detached lid");
  });

  test("the coil count sets the crests and grooves between the foot and the lid", () => {
    for (const [coils, stations] of [
      [1, [[0.1, 0.24], [0.23, 0.25], [0.36, 0.24]]],
      [2, [[0.1, 0.24], [0.165, 0.25], [0.23, 0.24], [0.295, 0.25], [0.36, 0.24]]],
    ] as const) {
      const declaration = AutoMovieArchetypeScenicBasket.create({
        ...AutoMovieArchetypeScenicBasket.REFERENCE,
        kind: "coilBasket",
        build: { coils, foot: 0.25, lid: 0.1, groove: 0.04 },
      });
      const wall = drawnPoints(declaration)("body");
      for (const [height, radius] of stations) {
        const ring = wall.filter(({ y }) => Math.abs(y - height) <= 1e-9);
        assert.ok(ring.length > 0, `missing section at ${height}`);
        assertNear(Math.max(...ring.map(({ x }) => x)), radius, `${coils} coils at ${height}`);
      }
    }
  });

  test("a fish basket keeps its floor and carries one wall per panel", () => {
    const palette = ["#701025", "#458236", "#116193"] as const;
    for (const panels of [3, 4, 8]) {
      const fish = prepareArchetype(AutoMovieArchetypeScenicBasket.create({
        ...AutoMovieArchetypeScenicBasket.REFERENCE, kind: "woodenFishBasket", build: { panels, floor: 0.15 },
        colors: { panels: palette },
      }));
      const names = new Set(fish.model.parts.map(({ name }) => name).filter((name) => name?.startsWith("willow-panel-")));
      assert.deepEqual(names, new Set(Array.from({ length: panels }, (_, i) => `willow-panel-${i}`)));
      for (let index = 0; index < panels; ++index) {
        const wall = fish.model.parts.filter(({ name }) => name === `willow-panel-${index}`);
        for (const piece of wall) {
          const color = fish.model.materials.find(({ id }) => id === piece.material)?.baseColor.hex;
          assert.equal(color, palette[index % palette.length], piece.id);
        }
      }
      assertNear(fish.site("inside").y, 0.06, "floor");
      assert.deepEqual(fish.model.affordances.map(({ id }) => id), ["inside"]);
      assert.equal(fish.model.properties?.mass, 1);
    }
  });

  test("the basket reports the rejected wall input once and keeps the independent floor", () => {
    const { REFERENCE, create } = AutoMovieArchetypeScenicBasket;
    for (const [input, value] of [["coils", 0], ["coils", 1.5], ["panels", 2], ["panels", 3.5]] as const) {
      const declaration = input === "coils"
        ? create({ ...REFERENCE, kind: "coilBasket", build: { coils: value } })
        : create({ ...REFERENCE, kind: "woodenFishBasket", build: { panels: value } });
      const group = declaration.groups?.find(({ count }) => count.name === input);
      assert.ok(group);
      assert.equal(group.count.value, value);
      assert.equal(group.count.least, input === "coils" ? 1 : 3);
      const result = archetypeFamilyCompiler.model.compile(declaration);
      const faults = requireDrawnFaults(result);
      assert.deepEqual(faults.map((fault) => [fault.segments.at(-1), fault.value]), [[input, value]]);
      assert.ok(result.value);
      const floor = input === "coils" ? "foot" : "floor";
      assert.ok(result.value.model.parts.some(({ name }) => name === floor), floor);
      assert.ok(result.value.model.affordances.some(({ id }) => id === "inside"));
      assert.equal(result.value.model.properties?.mass, REFERENCE.mass);
    }
  });

  test("is whole, with a lid that lifts, unless a piece is asked for", () => {
    assert.deepEqual(basket("whole"), basket());
    assert.deepEqual(Object.keys(basket().controls ?? {}), ["lid"]);
    readObjects({ whole: basket() }, ({ site }) => {
      const shutTop = site("whole", "top").at[1];
      const liftedTop = site("whole", "top", { lid: 0.08 }).at[1];
      assert.ok(Math.abs(liftedTop - shutTop - 0.08) <= 1e-9, "lid lifts by stroke");
      assert.deepEqual(site("whole", "inside", { lid: 0.08 }).at, site("whole", "inside").at);
    });
  });

  test("shares its parts and sites between the open basket and the lid", () => {
    const open = basket("open");
    const lid = basket("lid");
    assert.deepEqual(Object.keys(open.controls ?? {}), []);
    assert.deepEqual(Object.keys(lid.controls ?? {}), []);
    readObjects({ whole: basket(), open, lid }, ({ site, sites }) => {
      const openSites = sites("open");
      assert.ok(openSites.includes("edge") && openSites.includes("inside"));
      assert.ok(!openSites.includes("lidGrip") && !openSites.includes("top"));
      const lidSites = sites("lid");
      assert.ok(
        lidSites.includes("lidGrip") && lidSites.includes("seat") && lidSites.includes("top"),
      );
      assert.ok(!lidSites.includes("inside"));
      assert.ok(
        Math.abs(
          site("open", "edge").at[1] + site("lid", "top").at[1] - site("whole", "top").at[1],
        ) <= 1e-9,
        "stacked height matches whole basket",
      );
    });
  });

  test("builds a panelled fish basket and preserves dual detail across coil and fish baskets", () => {
    const fish = AutoMovieArchetypeScenicBasket.part({
      kind: "woodenFishBasket",
      diameter: 0.4,
      height: 0.4,
      kg: 1,
    });
    readObjects({ fish }, ({ extent, sites }) => {
      assert.ok(Math.abs(extent("fish").max.y - 0.4) <= 1e-9);
      const fishSites = sites("fish");
      for (const id of ["rest", "inside", "mouth", "edge", "leftGrip", "rightGrip"]) {
        assert.ok(fishSites.includes(id), id);
      }
    });
    assertPartDualDetail({
      whole: basket("whole"),
      open: basket("open"),
      lid: basket("lid"),
      fish,
    });
  });
});
