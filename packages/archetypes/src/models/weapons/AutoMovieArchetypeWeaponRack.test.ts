import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeWeaponRack } from "./AutoMovieArchetypeWeaponRack";

test("matches the centres of every seat and notch on a rack of stated sizes", () => {
  for (const slots of [3, 4, 6]) {
    const { site, model, affordance, reader } = prepareArchetype(AutoMovieArchetypeWeaponRack.create({
      sizes: "specimen", width: 0.82, depth: 0.3, height: 0.9, base: 0.04, post: 0.05,
      slots, mass: 10,
      build: {
        seat: { width: 0.06, depth: 0.08, recess: 0.012 },
        notch: { width: 0.04, depth: 0.014 },
      },
    }));
    assert.equal(model.affordances.length, 2 * slots);
    assertNear(archetypeExtent(reader, "z", ["base"]).size, 0.3, "base depth");
    for (let i = 1; i <= slots; ++i) {
      const slot = site(`slot${i}`);
      const rail = site(`rail${i}`);
      assertNear(slot.x, ((i - 0.5) / slots - 0.5) * 0.72, "seat between posts");
      assertNear(slot.y, 0.028, "seat floor");
      assertNear(affordance(`slot${i}`).width!, 0.06, "seat width");
      assertNear(affordance(`slot${i}`).depth!, 0.08, "seat depth");
      assertNear(rail.x, slot.x, "aligned notch");
      assertNear(rail.y, 0.875, "rail middle");
      assertNear(rail.z, 0.011, "notch back");
    }
  }
});

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= 1e-6,
    `${label}: ${got}, ${wanted} expected`,
  );
}

describe("AutoMovieArchetypeWeaponRack", (): void => {
  test("builds each read stand whole to its maker's width, depth and height", (): void => {
    for (const [model, width, depth, railHeight] of [
      ["medievalExtreme", 0.66, 0.23, 0.84],
      ["gladney", 0.695, 0.22, 0.66],
    ] as const) {
      const rack = AutoMovieArchetypeWeaponRack.part({ model });
      assertPartDualDetail({ rack });
      const fixture = openPartFixture({ rack });
      try {
        const bounds = fixture.extent("rack");
        near(bounds.max.x - bounds.min.x, width, `${model} width`);
        near(bounds.max.z - bounds.min.z, depth, `${model} depth`);
        assert.ok(bounds.max.y - bounds.min.y >= railHeight, `${model} height`);
        assert.ok(fixture.weigh("rack").mass > 0, `${model} mass`);
      } finally {
        fixture.close();
      }
    }
  });

  test("spaces six slots evenly across the rack, each under its rail notch", (): void => {
    for (const model of ["medievalExtreme", "gladney"] as const) {
      readObjects(
        { rack: AutoMovieArchetypeWeaponRack.part({ model, slots: 6 }) },
        ({ site }) => {
          const xs = [1, 2, 3, 4, 5, 6].map((k) => site("rack", `slot${k}`).at[0]);
          const pitch = xs[1]! - xs[0]!;
          assert.ok(pitch > 0, `${model} positive pitch`);
          for (const k of [1, 2, 3, 4, 5, 6] as const) {
            const slot = site("rack", `slot${k}`);
            const rail = site("rack", `rail${k}`);
            if (k > 1) near(slot.at[0] - xs[k - 2]!, pitch, `${model} slot${k} spacing`);
            near(rail.at[0], slot.at[0], `${model} rail${k} over slot${k}`);
            near(slot.out[1], 1, `${model} slot${k} faces up`);
            near(rail.out[2], 1, `${model} rail${k} faces forward`);
            assert.ok(rail.at[1] > slot.at[1], `${model} rail${k} above slot${k}`);
          }
        },
      );
    }
  });

  test("stands as many slots as its author states", (): void => {
    const rack = AutoMovieArchetypeWeaponRack.part({
      width: 1.08,
      depth: 0.25,
      height: 0.9,
      slots: 10,
    });
    readObjects({ rack }, ({ site, sites }) => {
      assert.equal(sites("rack").filter((id) => id.startsWith("slot")).length, 10);
      assert.equal(sites("rack").filter((id) => id.startsWith("rail")).length, 10);
      near(site("rack", "slot1").at[0], -site("rack", "slot10").at[0], "symmetric outer slots");
      near(site("rack", "rail10").at[0], site("rack", "slot10").at[0], "rail10 over slot10");
    });
  });

  test("declares pure part variants", () => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const changes = (root: IAutoMoviePartUse): boolean =>
      requireArchetypeFixture(session.update(AutoMovieArchetypePart.model("weaponrack-part", root)));
    const make = (params?: AutoMovieArchetypeWeaponRack.IPartParams): IAutoMoviePartUse =>
      AutoMovieArchetypePart.use(AutoMovieArchetypeWeaponRack.part(params));
    try {
      requireArchetypeFixture(session.add(AutoMovieArchetypePart.model("weaponrack-part", make())));
      assert.equal(changes(make()), false);
      for (const next of [
        () => make({ model: "gladney", slots: 6 }),
        () => make({ slots: 4, width: 0.5 }),
      ]) {
        assert.equal(changes(next()), true);
        assert.equal(changes(next()), false);
      }
    } finally {
      session.close();
    }
  });
});
