import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { AutoMovieArchetypeCargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeMoldedCrate } from "../../models/props/container/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "../../models/props/container/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { SCENIC_CONTAINER_BANDS } from "./SCENIC_CONTAINER_BANDS";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

type Sizes = Partial<Record<"width" | "height" | "depth" | "mass", number>>;

const SPECIMEN: Required<Sizes> = { width: 0.5, height: 0.4, depth: 0.3, mass: 1 };

/** Each container of the author's own sizes. */
const MADE = {
  coilBasket: (sizes: Sizes) => AutoMovieArchetypeScenicBasket.create({ kind: "coilBasket", ...sizes }, 1),
  woodenFishBasket: (sizes: Sizes) => AutoMovieArchetypeScenicBasket.create({ kind: "woodenFishBasket", ...sizes }, 1),
  plankCoffer: (sizes: Sizes) => AutoMovieArchetypePlankCoffer.create(sizes, 1),
  cargoPod: (sizes: Sizes) => AutoMovieArchetypeCargoPod.create(sizes, 1),
} as const;

const reports = (declaration: IAutoMovieModelDeclaration, dimension: string): void =>
  assert.ok(
    requireDrawnFaults(compiler.model.compile(declaration)).some(({ path }) => path.includes(dimension)),
    `${declaration.name} ${dimension}`,
  );

test("reports each size and mass of a container that is missing or zero", () => {
  for (const create of Object.values(MADE)) {
    requireDrawnFaults(compiler.model.compile(create({})));
    for (const dimension of Object.keys(SPECIMEN))
      reports(create({ ...SPECIMEN, [dimension]: 0 }), dimension);
  }
});

test("reports each size and mass on the wrong side of zero for the published crate", () => {
  for (const [dimension, { value }] of Object.entries(SCENIC_CONTAINER_BANDS.moldedCrate))
    reports(AutoMovieArchetypeMoldedCrate.create({ [dimension]: -value }, 1), dimension);
});
