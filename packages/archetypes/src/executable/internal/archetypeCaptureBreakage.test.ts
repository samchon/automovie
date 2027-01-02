import type { AutoMovieCompilerModel } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWall } from "../../templates/architecture/AutoMovieArchetypeWall";
import { BREACHING } from "../cases/internal/BREACHING";
import { WALL_INPUTS } from "../cases/internal/WALL_INPUTS";
import { archetypeFamilyCompiler } from "../cases/internal/archetypeFamilyCompiler";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { asPartCase } from "../cases/internal/asPartCase";

/** The compiler with some of its operations answered otherwise. */
function altered(
  model: AutoMovieCompilerModel,
  answers: Partial<Pick<AutoMovieCompilerModel, "compile" | "prepare">>,
): AutoMovieCompilerModel {
  return new Proxy(model, {
    get: (target, key): unknown => {
      if (Object.hasOwn(answers, key)) return Reflect.get(answers, key);
      const member: unknown = Reflect.get(target, key);
      return typeof member === "function" ? member.bind(target) : member;
    },
  });
}

test.each(Object.entries(archetypeCaptureBreakage()))(
  "%s stands intact with every finding where its break is not to be had",
  (_name, create): void => {
    const { model } = archetypeFamilyCompiler;
    const sound = create(model);
    const intact = sound.members[0]!;
    const rest = { members: [intact], faults: sound.faults };
    assert.ok(sound.members.length > 1);

    // A reader prepared for no table refuses the break by itself.
    const bare: AutoMovieCompilerModel["prepare"] = (source) => model.prepare(source, { tables: [], sites: [] });
    const refused = requireArchetypeFixture(bare(intact.publication!, { tables: [], sites: [] })).read({
      type: "broken", state: {}, hit: { energy: 1, momentum: { x: 0, y: 0, z: 0 } }, scenes: true,
    });
    if (refused.success) assert.fail("The break is not prepared.");
    const [error] = refused.errors;
    assert.equal(error!.reason, "This projection was not prepared.");
    assert.deepEqual(create(altered(model, { prepare: bare })), {
      ...rest, faults: [...rest.faults, { label: "broken", finding: error }],
    });

    // Without a reader, findings that share a path and a reason all stand in their order.
    const errors = [error!, { ...error!, value: "another table" }];
    const warnings = [{ ...error!, severity: "warning" as const }];
    const unread = altered(model, { prepare: () => ({ success: false, value: null, errors, warnings }) });
    assert.deepEqual(create(unread), {
      ...rest,
      faults: [...rest.faults, ...[...errors, ...warnings].map((finding) => ({ label: "intact", finding }))],
    });
  },
);

test("a wall that its hit leaves whole is drawn intact with the reason", (): void => {
  const { model } = archetypeFamilyCompiler;
  const create = archetypeCaptureBreakage()["fracture-wall-breach"]!;
  for (const [wall, told] of [
    [AutoMovieArchetypeWall.part({ ...BREACHING, fractureEnergy: 4000 }), {
      path: "hit.energy", value: 2000, feasible: { kind: "range", minimum: 4000, maximum: null, unit: "J" },
    }],
    [AutoMovieArchetypeWall.part(WALL_INPUTS.full), { path: "contact.fracture", value: null, feasible: null }],
  ] as const) {
    const compiled = model.compile(asPartCase("case", wall));
    const publication = requireArchetypeFixture(compiled);
    const { members, faults } = create(altered(model, { compile: () => compiled }));
    assert.deepEqual(members, [{
      name: "intact",
      scene: requireArchetypeFixture(model.product(publication, { type: "scene" })),
      publication,
      affordances: publication.model.affordances,
    }]);
    const last = faults.at(-1)!;
    assert.deepEqual(faults.slice(0, -1).map(({ finding }) => finding), compiled.warnings ?? []);
    assert.equal(last.label, "broken");
    if (last.finding.domain !== "archetype") assert.fail(last.finding.reason);
    const { severity, path, value, feasible } = last.finding;
    assert.deepEqual({ severity, path, value, feasible }, { severity: "error", ...told });
  }
});
