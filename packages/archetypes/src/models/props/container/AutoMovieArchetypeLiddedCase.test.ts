import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { LIDDED_CASE_MODELS } from "../../../internal/container-geometry/LIDDED_CASE_MODELS";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLiddedCase } from "./AutoMovieArchetypeLiddedCase";

const UNLOCKED = { leftLatch: 120, rightLatch: 120 } as const;

describe("AutoMovieArchetypeLiddedCase", () => {
  it("opens the model lid on its back hinge while the cargo floor stays down", () => {
    for (const params of [
      { model: "thon60" },
      { model: "flyht120" },
      { model: "specimen", width: 0.8, depth: 0.45, height: 0.5, wall: 0.012, mass: 15 },
    ] as const) {
      const { model, site } = prepareArchetype(AutoMovieArchetypeLiddedCase.create(params));
      const sizes = params.model === "specimen" ? params : LIDDED_CASE_MODELS[params.model];
      assert.ok(Math.abs(model.properties!.mass - sizes.mass) < 1e-9);
      const rest = site("top");
      assert.ok(Math.abs(rest.y - sizes.height) < 1e-9);
      for (const lid of [0, 45, 95]) {
        const state = { leftLatch: [120], rightLatch: [120], lid: [lid] };
        const floor = site("inside", state);
        assert.ok(Math.abs(floor.y - sizes.wall) < 1e-9);
        const angle = lid * Math.PI / 180;
        const top = site("top", state);
        const rise = sizes.depth / 2 * Math.sin(angle) + sizes.wall * Math.cos(angle);
        assert.ok(Math.abs(top.y - (sizes.height - sizes.wall + rise)) < 1e-9);
      }
    }
  });

  it("leaves the room its maker states between its boards", () => {
    const outside = { width: 0.614, height: 0.414, depth: 0.414 };
    readObjects(
      {
        thon60: AutoMovieArchetypeLiddedCase.part({ model: "thon60" }),
        thicker: AutoMovieArchetypeLiddedCase.part({ ...outside, wall: 0.01, kg: 14 }),
      },
      ({ compiler }) => {
        const insideOf = (id: string) =>
          requireArchetypeFixture(
            compiler.model.product(
              { type: "reference", target: "part-model", id },
              { type: "affordances" },
            ),
          ).find((site) => site.id === "inside")!;

        const room = insideOf("thon60");
        assert.ok(room.surface?.type === "patch", "thon60 inside patch");
        const roomXs = room.surface.outline.map((p) => p.x);
        const roomZs = room.surface.outline.map((p) => p.z);
        assert.ok(nclose(Math.max(...roomXs) - Math.min(...roomXs), 0.6, 1e-9));
        assert.ok(nclose(Math.max(...roomZs) - Math.min(...roomZs), 0.4, 1e-9));
        assert.ok(vclose(room.frame.translation, { x: 0, y: 0.007, z: 0 }, 1e-9));

        // Thicker boards at the same outside size narrow the interior room.
        const narrow = insideOf("thicker");
        assert.ok(narrow.surface?.type === "patch", "thicker inside patch");
        const narrowXs = narrow.surface.outline.map((p) => p.x);
        const narrowZs = narrow.surface.outline.map((p) => p.z);
        const narrowWidth = Math.max(...narrowXs) - Math.min(...narrowXs);
        assert.ok(nclose(narrowWidth, 0.594, 1e-9));
        assert.ok(nclose(Math.max(...narrowZs) - Math.min(...narrowZs), 0.394, 1e-9));
        assert.ok(narrowWidth < 0.598, "thicker boards shut out 598 mm load");
      },
    );
  });

  it("opens about its back edge with everything the lid bears", () => {
    readObjects({ box: AutoMovieArchetypeLiddedCase.part() }, ({ site }) => {
      const edge = { x: 0, y: 0.407, z: -0.207 };
      for (const id of ["lidGrip", "top", "label"] as const) {
        const [x, y, z] = site("box", id).at;
        const [ox, oy, oz] = site("box", id, { ...UNLOCKED, lid: 90 }).at;
        assert.ok(
          vclose(
            { x: ox, y: oy, z: oz },
            { x, y: edge.y + (z - edge.z), z: edge.z - (y - edge.y) },
            1e-9,
          ),
          id,
        );
      }
      for (const id of ["inside", "leftGrip", "rightGrip"] as const) {
        const closed = site("box", id);
        const opened = site("box", id, { ...UNLOCKED, lid: 90 });
        assert.deepEqual(opened, closed, id);
      }
      assert.throws(() => site("box", "lidGrip", { ...UNLOCKED, lid: 120 }));
    });
  });

  it("locks the lid while either latch stays shut and opens once both turn down", () => {
    readObjects({ box: AutoMovieArchetypeLiddedCase.part() }, ({ compiler, site }) => {
      const reader = requireArchetypeFixture(
        compiler.parts.prepare("box", {
          ports: [],
          controls: ["lid", "leftLatch", "rightLatch"],
        }),
      );
      try {
        assert.equal(reader.pose({ lid: 30 }, { leftLatch: 0, rightLatch: 0 }).success, false);
        assert.equal(
          reader.pose({ leftLatch: 120, lid: 30 }, { leftLatch: 120, rightLatch: 0 }).success,
          false,
        );
        assert.equal(
          reader.pose({ ...UNLOCKED, lid: 95 }, UNLOCKED).success,
          true,
        );
      } finally {
        reader.close();
      }
      assert.ok(site("box", "lidGrip", { ...UNLOCKED, lid: 95 }).at[1] > 0.7);
    });
  });

  it("keeps the second maker's board gauge, clear span and mass together", () => {
    readObjects({ box: AutoMovieArchetypeLiddedCase.part({ model: "flyht120" }) }, ({ compiler, weigh }) => {
      const cavity = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "box" },
          { type: "affordances" },
        ),
      ).find(({ id }) => id === "inside")!;
      assert.ok(cavity.surface?.type === "patch", "flyht120 inside patch");
      const xs = cavity.surface.outline.map((p) => p.x);
      const zs = cavity.surface.outline.map((p) => p.z);
      assert.ok(
        nclose(
          Math.max(...xs) - Math.min(...xs),
          LIDDED_CASE_MODELS.flyht120.width - 2 * LIDDED_CASE_MODELS.flyht120.wall,
          1e-9,
        ),
      );
      assert.ok(
        nclose(
          Math.max(...zs) - Math.min(...zs),
          LIDDED_CASE_MODELS.flyht120.depth - 2 * LIDDED_CASE_MODELS.flyht120.wall,
          1e-9,
        ),
      );
      assert.ok(nclose(cavity.frame.translation.y, LIDDED_CASE_MODELS.flyht120.wall, 1e-9));
      assert.ok(nclose(weigh("box").mass, LIDDED_CASE_MODELS.flyht120.mass, 1e-9));
    });
  });

  it("takes a case of an author's own size and reports boards that leave no room", () => {
    const own = { width: 0.4, height: 0.25, depth: 0.3, kg: 4 } as const;
    readObjects({ box: AutoMovieArchetypeLiddedCase.part({ ...own, wall: 0.012 }) }, ({ compiler }) => {
      const cavity = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "box" },
          { type: "affordances" },
        ),
      ).find(({ id }) => id === "inside")!;
      assert.ok(cavity.surface?.type === "patch", "own inside patch");
      const xs = cavity.surface.outline.map((p) => p.x);
      const zs = cavity.surface.outline.map((p) => p.z);
      assert.ok(nclose(Math.max(...xs) - Math.min(...xs), 0.376, 1e-9));
      assert.ok(nclose(Math.max(...zs) - Math.min(...zs), 0.276, 1e-9));
      assert.ok(nclose(cavity.frame.translation.y, 0.012, 1e-9));
    });
    assert.throws(() =>
      readObjects({ bad: AutoMovieArchetypeLiddedCase.part({ ...own, wall: 0.13 }) }, ({ weigh }) =>
        weigh("bad"),
      ),
    );
    assert.throws(() =>
      readObjects({ bad: AutoMovieArchetypeLiddedCase.part({ ...own, wall: 0 }) }, ({ weigh }) =>
        weigh("bad"),
      ),
    );
  });

  it("turns each latch down off its keeper", () => {
    readObjects({ box: AutoMovieArchetypeLiddedCase.part() }, ({ site }) => {
      for (const [latch, tab] of [
        ["leftLatch", "leftLatchGrip"],
        ["rightLatch", "rightLatchGrip"],
      ] as const) {
        const shut = site("box", tab).at;
        assert.ok(nclose(shut[1], 0.414, 1e-9), `${tab} at the lid's top`);
        const open = site("box", tab, { [latch]: 120 }).at;
        // The lid's front edge is 0.207 ahead of the middle.
        assert.ok(open[1] < 0.36 && open[2] > 0.25, `${tab} down and ahead`);
      }
    });
  });

  it("opens to a custom build opening angle and preserves dual detail", () => {
    const custom = AutoMovieArchetypeLiddedCase.part({ model: "thon60", opening: 105 });
    readObjects({ box: custom }, ({ site }) => {
      assert.ok(site("box", "lidGrip", { ...UNLOCKED, lid: 105 }).at[1] > 0.7);
      assert.throws(() => site("box", "lidGrip", { ...UNLOCKED, lid: 110 }));
    });
    assertPartDualDetail({ thon60: AutoMovieArchetypeLiddedCase.part() });
  });
});
