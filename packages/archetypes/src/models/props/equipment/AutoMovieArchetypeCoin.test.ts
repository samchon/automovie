import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeCoin } from "./AutoMovieArchetypeCoin";

const { REFERENCE, STANDARDS } = AutoMovieArchetypeCoin;

const coin = (
  sizes: Readonly<Record<AutoMovieArchetypeCoin.Dimension, number>>,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeCoin.create({
    ...sizes,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  archetypeFamilyCompiler.model.compile(declaration).success;

describe("AutoMovieArchetypeCoin", (): void => {
  test("builds the reference and every standard coin", (): void => {
    for (const sizes of [REFERENCE, ...Object.values(STANDARDS)])
      assert.ok(compiles(coin(sizes)));
  });

  test("sets the two faces inside a beveled rim and reeds only the rim", () => {
    const sizes = {
      diameter: 0.04, thickness: 0.003, mass: 0.03,
      colors: { rim: "#105070", face: "#dcb652" },
      build: { face: 0.7, relief: 0.2, edge: { inset: 0.1, height: 0.25 } },
    };
    const low = AutoMovieArchetypeCoin.create(sizes);
    const { site, model, affordance } = prepareArchetype(low);
    assertNear(model.properties!.mass, 0.03, "weighed coin");
    assertNear(affordance("faceObverse").width!, 0.028, "struck disc");
    assertNear(site("faceObverse").y, 0.0024, "upper face");
    assertNear(site("faceReverse").y, 0.0006, "lower face");
    assertNear(site("edge").y, 0.0015, "edge grip");
    const { before, drawn } = assertArchetypeDetail(
      low, AutoMovieArchetypeCoin.create({ ...sizes, detail: "high" }),
    );
    assert.deepEqual([...drawn], ["rim"]);
    const points = before("rim");
    for (const [height, radius] of [[0, 0.018], [0.00075, 0.02], [0.00225, 0.02], [0.003, 0.018]] as const) {
      const ring = points.filter(({ y }) => Math.abs(y - height) < 1e-7);
      assert.ok(ring.length > 0);
      assert.ok(Math.abs(Math.max(...ring.map(({ x, z }) => Math.hypot(x, z))) - radius) < 1e-7);
    }
    for (const part of model.parts) {
      assert.ok(part.name === "rim" || part.name === "face");
      const finish = model.materials.find(({ id }) => id === part.material);
      assert.equal(finish?.baseColor.hex, sizes.colors[part.name]);
    }
  });

  test("reports a coin without mass", (): void => {
    assert.ok(!compiles(coin({ ...REFERENCE, mass: 0 })));
  });

  test("reports a coin without thickness", (): void => {
    assert.ok(!compiles(coin({ ...REFERENCE, thickness: 0 })));
  });
});
