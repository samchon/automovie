import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeScenicBasket } from "../../../index";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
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
    const whole = AutoMovieArchetypeScenicBasket.part({
      kind: "coilBasket",
      diameter: 0.5,
      height: 0.4,
      kg: 1,
      build: { coils: 5, foot: 0.25, floor: 0.2, lid: 0.1, lift: 0.3 },
    });
    readObjects({ whole }, ({ site }) => {
      for (const lid of [0, 0.06, 0.12]) {
        assertNear(site("whole", "top", { lid }).at[1], 0.4 + lid, "lid top");
        assertNear(site("whole", "inside", { lid }).at[1], 0.02, "stationary floor");
      }
    });
    const separate = AutoMovieArchetypeScenicBasket.part({
      kind: "coilBasket",
      piece: "lid",
      diameter: 0.5,
      height: 0.4,
      kg: 0.2,
      build: { coils: -1, lid: 0.1 },
    });
    assert.equal(separate.uses.object?.draw?.limits?.coils, undefined);
    assert.deepEqual(separate, AutoMovieArchetypeScenicBasket.part({
      kind: "coilBasket",
      piece: "lid",
      diameter: 0.5,
      height: 0.4,
      kg: 0.2,
      build: { lid: 0.1 },
    }));
    readObjects({ lid: separate }, ({ site, sites }) => {
      assert.deepEqual([...sites("lid")].sort(), ["lidGrip", "rest", "seat", "top"]);
      assertNear(site("lid", "top").at[1] - site("lid", "seat").at[1], 0.04, "detached lid");
    });
  });

  test("the coil count sets the crests and grooves between the foot and the lid", () => {
    for (const [coils, stations] of [
      [1, [[0.1, 0.24], [0.23, 0.25], [0.36, 0.24]]],
      [2, [[0.1, 0.24], [0.165, 0.25], [0.23, 0.24], [0.295, 0.25], [0.36, 0.24]]],
    ] as const) {
      const part = AutoMovieArchetypeScenicBasket.part({
        kind: "coilBasket",
        diameter: 0.5,
        height: 0.4,
        build: { coils, foot: 0.25, lid: 0.1, groove: 0.04 },
      });
      const body = part.uses.body?.part;
      assert.ok(body && typeof body === "object" && "type" in body && body.type === "leaf");
      assert.equal(body.element.shape.type, "tube");
      if (body.element.shape.type === "tube") {
        assert.equal(body.element.shape.stations.length, stations.length);
        for (let i = 0; i < stations.length; ++i) {
          const [expectedY, expectedRadius] = stations[i]!;
          const actual: (typeof body.element.shape.stations)[number] = body.element.shape.stations[i]!;
          assert.ok(typeof actual.y === "number");
          assert.ok(typeof actual.outer === "number");
          assertNear(actual.y, expectedY, `${coils} coils y[${i}]`);
          assertNear(actual.outer, expectedRadius, `${coils} coils radius[${i}]`);
        }
      }
    }
  });

  test("a fish basket keeps its floor and carries one wall per panel", () => {
    const palette = ["#701025", "#458236", "#116193"] as const;
    for (const panels of [3, 4, 8]) {
      const fish = AutoMovieArchetypeScenicBasket.part({
        kind: "woodenFishBasket",
        diameter: 0.4,
        height: 0.4,
        kg: 1,
        build: { panels, floor: 0.15 },
        colors: { panels: palette },
      });
      const names = Object.keys(fish.uses).filter((name) => name.startsWith("willow-panel-")).sort();
      assert.deepEqual(names, Array.from({ length: panels }, (_, i) => `willow-panel-${i}`));
      for (let index = 0; index < panels; ++index) {
        const piece = fish.uses[`willow-panel-${index}`]?.part;
        assert.ok(piece && typeof piece === "object" && "type" in piece && piece.type === "leaf");
        assert.equal(piece.element.color, palette[index % palette.length], `willow-panel-${index}`);
      }
      readObjects({ fish }, ({ site, sites, weigh }) => {
        assertNear(site("fish", "inside").at[1], 0.06, "floor");
        assert.ok(sites("fish").includes("inside"));
        assert.equal(weigh("fish").mass, 1);
      });
    }
  });

  test("the basket reports the rejected wall input once and keeps the independent floor", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [kind, input, value, least] of [
        ["coilBasket", "coils", 0, 1],
        ["coilBasket", "coils", 1.5, 1],
        ["woodenFishBasket", "panels", 2, 3],
        ["woodenFishBasket", "panels", 3.5, 3],
      ] as const) {
        const part = kind === "coilBasket"
          ? AutoMovieArchetypeScenicBasket.part({
              kind, diameter: 0.4, height: 0.4, kg: 1, build: { coils: value },
            })
          : AutoMovieArchetypeScenicBasket.part({
              kind, diameter: 0.4, height: 0.4, kg: 1, build: { panels: value },
            });
        assert.equal(part.uses.object?.draw?.fixed?.[input], value);
        assert.equal(part.uses.object?.draw?.limits?.[input]?.minimum, least);
        assert.ok(
          kind === "coilBasket"
            ? part.uses.foot && !part.uses.body
            : part.uses.floor && !part.uses["willow-panel-0"],
        );
        const product = readPartProducts(compiler, part);
        assert.ok(product.errors.some((fault) => fault.path.endsWith(input) && fault.value === value), JSON.stringify(product.errors));
        assert.ok(product.sites?.some(({ id }) => id === "inside"));
        assert.equal(product.weight?.mass, 1);
      }
    } finally {
      compiler.close();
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
