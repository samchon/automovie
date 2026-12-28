import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePourVessel } from "./AutoMovieArchetypePourVessel";

const KINDS = ["cup", "pitcher"] as const;

function near(
  got: number,
  wanted: number,
  label: string,
  within: number = 1e-9,
): void {
  assert.ok(
    Math.abs(got - wanted) <= within,
    `${label}: ${got}, ${wanted} expected`,
  );
}

describe("AutoMovieArchetypePourVessel", (): void => {
test("stands the floor on the ground, closes the wall on it and opens the mouth at the rim", (): void => {
  for (const kind of KINDS) {
    const build = AutoMovieArchetypePourVessel.BUILDS[kind];
    readObjects({ vessel: AutoMovieArchetypePourVessel.part({ kind }) }, ({ extent, site }) => {
      const bounds = extent("vessel");
      near(bounds.min.y, 0, `${kind} floor on the ground`);
      near(site("vessel", "inside").at[1], build.floor, `${kind} interior on the floor`);
      near(site("vessel", "mouth").at[1], bounds.max.y, `${kind} mouth at the rim`);
    });
  }
});

test("pours a pitcher over its spout's outer tip, at the rim's height", (): void => {
  const { fixed } = AutoMovieArchetypePourVessel.MODELS.pitcher.taizeCruche;
  const build = AutoMovieArchetypePourVessel.BUILDS.pitcher;
  readObjects({ pitcher: AutoMovieArchetypePourVessel.part({ kind: "pitcher" }) }, ({ extent, site }) => {
    const lip = site("pitcher", "lip").at;
    const expectedTip = (fixed.diameter / 2) * (1 + build.spout.reach) - build.wall / 2;
    near(lip[2], expectedTip, "the spout's tip");
    near(lip[1], extent("pitcher").max.y, "at the rim");
    assert.ok(lip[2] > fixed.diameter / 2, "spout projects past rim");
  });
});

test("hooks the handle's loop behind the vessel at mid-height, its stubs reaching into the wall", (): void => {
  for (const kind of KINDS) {
    const build = AutoMovieArchetypePourVessel.BUILDS[kind];
    const fixed =
      kind === "cup"
        ? AutoMovieArchetypePourVessel.MODELS.cup.smartCoffee.fixed
        : AutoMovieArchetypePourVessel.MODELS.pitcher.taizeCruche.fixed;
    readObjects({ vessel: AutoMovieArchetypePourVessel.part({ kind }) }, ({ compiler, extent }) => {
      const bounds = extent("vessel");
      const affordances = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "vessel" },
          { type: "affordances" },
        ),
      );
      const scene = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "vessel" },
          { type: "scene" },
        ),
      );
      const handle = affordances.find((site) => site.id === "grip")!;
      assert.ok(handle.surface?.type === "line", `${kind} handle line`);
      near(handle.frame.translation.y, bounds.max.y / 2, `${kind} at mid-height`);
      near(
        handle.frame.translation.z,
        -(fixed.diameter / 2 + build.opening + build.bar),
        `${kind} on the bar`,
      );
      assert.ok(handle.frame.translation.z < -fixed.diameter / 2, `${kind} behind the wall`);
      near(2 * (handle.surface.radius ?? 0), 2 * build.bar, `${kind} closes round the bar`);
      near(
        handle.surface.points[1]!.x - handle.surface.points[0]!.x,
        build.loop,
        `${kind} loop between the stubs`,
      );
      assert.ok(scene.parts.some((part) => part.id.includes("handleBar")), `${kind} bar`);
      assert.ok(scene.parts.some((part) => part.id.includes("handlePostA")), `${kind} post A`);
      assert.ok(scene.parts.some((part) => part.id.includes("handlePostB")), `${kind} post B`);
    });
  }
});

test("preserves mass, sites and extent across low and high detail for cup and pitcher", (): void => {
  assertPartDualDetail({
    cup: AutoMovieArchetypePourVessel.part({ kind: "cup" }),
    pitcher: AutoMovieArchetypePourVessel.part({ kind: "pitcher" }),
  });
});
});
