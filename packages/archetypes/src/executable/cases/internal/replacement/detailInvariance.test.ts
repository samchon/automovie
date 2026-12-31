import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { comparePartProducts } from "../../../../internal/test/part-changes/comparePartProducts";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDoor } from "../../../../templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeFloorHazardPatch } from "../../../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeAshtray } from "../../../../templates/props/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBanknote } from "../../../../templates/props/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeComb } from "../../../../templates/props/AutoMovieArchetypeComb";
import { AutoMovieArchetypeWheelHub } from "../../../../templates/vehicles/AutoMovieArchetypeWheelHub";
import { comparePartPhysics } from "../comparePartPhysics";

const specimens: readonly (readonly [string, IAutoMoviePart])[] = [
  ["ashtray", AutoMovieArchetypeAshtray.part()],
  ["banknote", AutoMovieArchetypeBanknote.part()],
  ["door", AutoMovieArchetypeDoor.part()],
  ["floor-hazard", AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign" })],
  ["comb", AutoMovieArchetypeComb.part({ teeth: 9, kg: 0.04 })],
  ["wheel-hub", AutoMovieArchetypeWheelHub.part({ mass: 12 })],
];

for (const [name, part] of specimens)
  test(`${name} keeps every physical product between low and high detail`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const low = readPartProducts(compiler, AutoMovieArchetypePart.use(part, { detail: "low" }));
      const high = readPartProducts(compiler, AutoMovieArchetypePart.use(part, { detail: "high" }));
      assert.deepEqual([low.errors, high.errors], [[], []]);
      // A part without a high-detail drawing warns only in high detail; that warning is a
      // detail-level diagnostic, not a physical product difference.
      const normalized = (product: typeof low) => ({
        ...product,
        warnings: product.warnings.filter(({ reason }) => !reason.startsWith("High detail requested on")),
      });
      const [left, right] = [normalized(low), normalized(high)];
      const comparison = comparePartProducts(left, right);
      for (const [field, differences] of Object.entries(comparison))
        assert.deepEqual(differences, [], `${name}: ${field}`);
      const findings = (product: typeof left) => [
        ...product.errors.map((finding) => ({ severity: "error" as const, ...finding })),
        ...product.warnings.map((finding) => ({ severity: "warning" as const, ...finding })),
      ];
      const physical = comparePartPhysics({
        key: name,
        owner: "AC36",
        target: name,
        lowProps: low.weight,
        highProps: high.weight,
        lowJoints: left.joints ?? [],
        highJoints: right.joints ?? [],
        lowSites: left.sites ?? [],
        highSites: right.sites ?? [],
        lowSolids: left.solids ?? {},
        highSolids: right.solids ?? {},
        lowFindings: findings(left),
        highFindings: findings(right),
      });
      assert.deepEqual(physical, [], name);
    } finally {
      compiler.close();
    }
  });
