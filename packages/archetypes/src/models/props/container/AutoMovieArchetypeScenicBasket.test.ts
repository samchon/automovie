import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScenicBasket } from "./AutoMovieArchetypeScenicBasket";

const basket = (piece?: AutoMovieArchetypeScenicBasket.Piece) =>
  AutoMovieArchetypeScenicBasket.part({
    kind: "coilBasket",
    diameter: 0.4,
    height: 0.4,
    kg: 1,
    ...(piece === undefined ? {} : { piece }),
  });

describe("AutoMovieArchetypeScenicBasket", () => {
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
