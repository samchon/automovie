import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCargoPod } from "./AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeMoldedCrate } from "./AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "./AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "./AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeScenicContainer } from "./AutoMovieArchetypeScenicContainer";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const location = { file: "src/models/props/container/AutoMovieArchetypeScenicContainer.test.ts", line: 18, column: 1 };
const specimen = { location, width: 0.5, height: 0.4, depth: 0.3, mass: 1 };
const publish = (model: IAutoMovieModelDeclaration) =>
  requireArchetypeFixture(compiler.model.compile(model));

test("the saved shapes and their named producers compile identically", () => {
  for (const seed of [1, 7]) {
    const own = {
      coilBasket: AutoMovieArchetypeScenicBasket.create({ ...specimen, kind: "coilBasket" }, seed),
      woodenFishBasket: AutoMovieArchetypeScenicBasket.create({ ...specimen, kind: "woodenFishBasket" }, seed),
      plankCoffer: AutoMovieArchetypePlankCoffer.create(specimen, seed),
      moldedCrate: AutoMovieArchetypeMoldedCrate.create({ location }, seed),
    };
    for (const kind of AutoMovieArchetypeScenicContainer.KINDS) {
      if (kind === "cargoPod") continue;
      const params = kind === "moldedCrate" ? { location } : specimen;
      const saved = AutoMovieArchetypeScenicContainer.create({ ...params, kind }, seed);
      assert.deepEqual(publish(saved).model, publish(own[kind]).model);
    }
  }
});

test("every listed producer makes what its own family makes", () => {
  const { PRODUCERS } = AutoMovieArchetypeScenicContainer;
  for (const [listed, own] of [
    [
      PRODUCERS.coilBasket({ ...specimen, kind: "coilBasket" }, 1),
      AutoMovieArchetypeScenicBasket.create({ ...specimen, kind: "coilBasket" }, 1),
    ],
    [
      PRODUCERS.woodenFishBasket({ ...specimen, kind: "woodenFishBasket" }, 1),
      AutoMovieArchetypeScenicBasket.create({ ...specimen, kind: "woodenFishBasket" }, 1),
    ],
    [PRODUCERS.plankCoffer(specimen, 1), AutoMovieArchetypePlankCoffer.create(specimen, 1)],
    [PRODUCERS.moldedCrate({ location }, 1), AutoMovieArchetypeMoldedCrate.create({ location }, 1)],
    [PRODUCERS.cargoPod(specimen, 1), AutoMovieArchetypeCargoPod.create(specimen, 1)],
  ] as const)
    assert.deepEqual(publish(listed).model, publish(own).model);
});

test("only the named cargo pod adds the lower mount", () => {
  for (const seed of [1, 7]) {
    const selected = publish(AutoMovieArchetypeScenicContainer.create({ ...specimen, kind: "cargoPod" }, seed));
    const mounted = publish(AutoMovieArchetypeCargoPod.create(specimen, seed));
    const chosen = selected.model;
    const own = mounted.model;
    assert.ok(own.affordances.some(({ id }) => id === "mount"));
    assert.deepEqual(chosen.parts, own.parts);
    assert.deepEqual(
      requireArchetypeFixture(compiler.model.product(selected, { type: "body" })),
      requireArchetypeFixture(compiler.model.product(mounted, { type: "body" })),
    );
    assert.deepEqual(chosen.properties, own.properties);
    assert.deepEqual(chosen.dimensions, own.dimensions);
    assert.deepEqual(chosen.affordances, own.affordances.filter(({ id }) => id !== "mount"));
  }
});

test("reports each unsupported measurement and each dimension outside its band", () => {
  for (const kind of AutoMovieArchetypeScenicContainer.KINDS) {
    for (const dimension of ["height", "width", "depth", "mass"] as const) {
      const band = AutoMovieArchetypeScenicContainer.BANDS[kind][dimension];
      const request = AutoMovieArchetypeScenicContainer.create({
        ...(kind === "moldedCrate" ? { location } : specimen),
        kind,
        [dimension]: band === undefined ? 0 : 2 * band.maximum,
      }, 1);
      const result = compiler.model.compile(request);
      const faults = requireDrawnFaults(result);
      assert.ok(faults.some(({ path }) => path.includes(dimension)));
    }
    if (kind !== "moldedCrate") {
      const missing = compiler.model.compile(AutoMovieArchetypeScenicContainer.create({ kind, location }, 1));
      requireDrawnFaults(missing);
    }
  }
});
