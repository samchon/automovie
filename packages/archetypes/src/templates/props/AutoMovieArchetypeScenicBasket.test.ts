import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScenicBasket } from "./AutoMovieArchetypeScenicBasket";

test.each([
  [{}, 1, 0.4],
  [{ piece: "open", kg: 0.8 }, 0.8, 0.86 * 0.4],
  [{ piece: "lid", kg: 0.2 }, 0.2, 0.14 * 0.4],
  [{ kind: "woodenFishBasket", kg: 1.1 }, 1.1, 0.4],
] as const)("stands a basket of %j at its height and mass", (params, kg, height) =>
  assertObjectPart(AutoMovieArchetypeScenicBasket.part(params), { kg, size: [undefined, height, undefined] }),
);

test("lifts the lid off and meets it again as its own piece", () =>
  readObjects(
    {
      whole: AutoMovieArchetypeScenicBasket.part(),
      open: AutoMovieArchetypeScenicBasket.part({ piece: "open" }),
      lid: AutoMovieArchetypeScenicBasket.part({ piece: "lid" }),
    },
    ({ site, weigh }) => {
      assertTriple(site("whole", "top").at, [0, 0.4, 0], "shut");
      assertTriple(site("whole", "top", { lid: 0.1 }).at, [0, 0.5, 0], "lifted a quarter");
      assertTriple(site("whole", "edge", { lid: 0.1 }).at, [0, 0.344, 0], "rim");
      // The two pieces stand apart as they stand together.
      const { at } = site("open", "edge");
      assertTriple(at, [0, 0.344, 0], "open rim");
      assertTriple(site("lid", "seat").at, [0, 0, 0], "seat");
      assert.ok(Math.abs(at[1] + site("lid", "top").at[1] - 0.4) <= 1e-9);
      assert.ok(weigh("lid").mass < weigh("open").mass);
    },
  ));

test("honors coil build overrides, ignores coils on detached lid and shapes crests and grooves", () => {
  const whole = AutoMovieArchetypeScenicBasket.part({
    kind: "coilBasket",
    diameter: 0.5,
    height: 0.4,
    kg: 1,
    build: { coils: 5, foot: 0.25, floor: 0.2, lid: 0.1, lift: 0.3 },
    colors: { foot: "#111111", body: "#222222", lid: "#333333" },
  });
  assert.ok(whole.uses.foot && whole.uses.body && whole.uses.cover);
  const foot = whole.uses.foot.part;
  const body = whole.uses.body.part;
  const cover = whole.uses.cover.part;
  assert.ok(foot && typeof foot === "object" && "type" in foot && foot.type === "leaf" && foot.element.color === "#111111");
  assert.ok(body && typeof body === "object" && "type" in body && body.type === "leaf" && body.element.color === "#222222");
  assert.ok(cover && typeof cover === "object" && "type" in cover && cover.type === "leaf" && cover.element.color === "#333333");
  readObjects({ whole }, ({ site }) => {
    for (const lid of [0, 0.06, 0.12]) {
      assert.ok(Math.abs(site("whole", "top", { lid }).at[1] - (0.4 + lid)) <= 1e-9);
      assert.ok(Math.abs(site("whole", "inside", { lid }).at[1] - 0.02) <= 1e-9);
    }
  });

  const lidWithInvalidCoils = AutoMovieArchetypeScenicBasket.part({
    kind: "coilBasket",
    piece: "lid",
    diameter: 0.5,
    height: 0.4,
    kg: 0.2,
    build: { coils: -1, lid: 0.1 },
  });
  const lidWithoutCoils = AutoMovieArchetypeScenicBasket.part({
    kind: "coilBasket",
    piece: "lid",
    diameter: 0.5,
    height: 0.4,
    kg: 0.2,
    build: { lid: 0.1 },
  });
  assert.deepEqual(lidWithInvalidCoils, lidWithoutCoils);
  assert.equal(lidWithInvalidCoils.uses.object?.draw?.limits?.coils, undefined);
  readObjects({ lid: lidWithInvalidCoils }, ({ site }) => {
    assert.ok(Math.abs(site("lid", "top").at[1] - site("lid", "seat").at[1] - 0.04) <= 1e-9);
  });

  const oneCoil = AutoMovieArchetypeScenicBasket.part({
    kind: "coilBasket",
    diameter: 0.5,
    height: 0.4,
    build: { coils: 1, foot: 0.25, lid: 0.1, groove: 0.04 },
  });
  const oneBody = oneCoil.uses.body?.part;
  assert.ok(oneBody && typeof oneBody === "object" && "type" in oneBody && oneBody.type === "leaf");
  assert.equal(oneBody.element.shape.type, "tube");
  if (oneBody.element.shape.type === "tube") {
    assert.equal(oneBody.element.shape.stations.length, 3);
  }
  const twoCoils = AutoMovieArchetypeScenicBasket.part({
    kind: "coilBasket",
    diameter: 0.5,
    height: 0.4,
    build: { coils: 2, foot: 0.25, lid: 0.1, groove: 0.04 },
  });
  const twoBody = twoCoils.uses.body?.part;
  assert.ok(twoBody && typeof twoBody === "object" && "type" in twoBody && twoBody.type === "leaf");
  if (twoBody.element.shape.type === "tube") {
    assert.equal(twoBody.element.shape.stations.length, 5);
  }
});

test("builds colored fish basket panels and keeps floor/inside/mass on invalid counts", () => {
  const palette = ["#701025", "#458236", "#116193"] as const;
  for (const panels of [3, 4, 8]) {
    const fish = AutoMovieArchetypeScenicBasket.part({
      kind: "woodenFishBasket",
      diameter: 0.4,
      height: 0.4,
      kg: 1,
      build: { panels, floor: 0.15 },
      colors: { floor: "#443322", panels: palette },
    });
    const names = Object.keys(fish.uses).filter((name) => name.startsWith("willow-panel-")).sort();
    assert.deepEqual(names, Array.from({ length: panels }, (_, i) => `willow-panel-${i}`));
    for (let index = 0; index < panels; ++index) {
      const panel = fish.uses[`willow-panel-${index}`]?.part;
      assert.ok(panel && typeof panel === "object" && "type" in panel && panel.type === "leaf");
      assert.equal(panel.element.color, palette[index % palette.length]);
      assert.equal(panel.element.shape.type, "loft");
      if (panel.element.shape.type === "loft") {
        assert.ok(panel.element.shape.inner !== undefined);
      }
      assert.ok(panel.drawing !== undefined);
    }
    const floor = fish.uses.floor?.part;
    assert.ok(floor && typeof floor === "object" && "type" in floor && floor.type === "leaf");
    assert.equal(floor.element.color, "#443322");
    readObjects({ fish }, ({ site, weigh }) => {
      assert.ok(Math.abs(site("fish", "inside").at[1] - 0.06) <= 1e-9);
      assert.ok(Math.abs(weigh("fish").mass - 1) <= 1e-9);
    });
  }

  for (const [kind, key, value, least] of [
    ["coilBasket", "coils", 0, 1],
    ["coilBasket", "coils", 1.5, 1],
    ["woodenFishBasket", "panels", 2, 3],
    ["woodenFishBasket", "panels", 3.5, 3],
  ] as const) {
    const part = kind === "coilBasket"
      ? AutoMovieArchetypeScenicBasket.part({ kind, diameter: 0.4, height: 0.4, kg: 1, build: { coils: value } })
      : AutoMovieArchetypeScenicBasket.part({ kind, diameter: 0.4, height: 0.4, kg: 1, build: { panels: value } });
    assert.equal(part.uses.object?.draw?.fixed?.[key], value);
    assert.equal(part.uses.object?.draw?.limits?.[key]?.minimum, least);
    assert.ok(kind === "coilBasket" ? part.uses.foot && !part.uses.body : part.uses.floor && !part.uses["willow-panel-0"]);
    assert.ok(part.sites?.inside);
    assert.equal(part.totalKg, 1);
  }
});

test("supports elliptical width and depth on coil and fish baskets", () => {
  const ovalCoil = AutoMovieArchetypeScenicBasket.part({
    kind: "coilBasket",
    width: 0.5,
    depth: 0.3,
    height: 0.4,
    kg: 1,
  });
  const body = ovalCoil.uses.body?.part;
  assert.ok(body && typeof body === "object" && "type" in body && body.type === "leaf");
  assert.equal(body.element.shape.type, "loft");
  const ovalFish = AutoMovieArchetypeScenicBasket.part({
    kind: "woodenFishBasket",
    width: 0.5,
    depth: 0.3,
    height: 0.4,
    kg: 1,
  });
  const floor = ovalFish.uses.floor?.part;
  assert.ok(floor && typeof floor === "object" && "type" in floor && floor.type === "leaf");
  assert.equal(floor.element.shape.type, "loft");
});
