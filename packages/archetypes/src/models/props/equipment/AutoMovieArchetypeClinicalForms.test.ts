import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMesh, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHammock as Hammock } from "../household/AutoMovieArchetypeHammock";
import { AutoMovieArchetypeClinicalMedical as Clinical } from "./AutoMovieArchetypeClinicalMedical";

const placement = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

/** The flat rest canvas can span the middle without a vertex there. */
function centreHeight({ positions, indices }: IAutoMovieMesh): number {
  let top = -Infinity;
  const count = indices?.length ?? positions.length / 3;
  for (let i = 0; i < count; i += 3)
    for (let edge = 0; edge < 3; ++edge) {
      const a = i + edge;
      const b = i + (edge + 1) % 3;
      const from = 3 * (indices?.[a] ?? a);
      const to = 3 * (indices?.[b] ?? b);
      const x = positions[from]!;
      const y = positions[from + 1]!;
      const end = positions[to]!;
      if (x === 0) top = Math.max(top, y);
      else if (x * end < 0)
        top = Math.max(top, y + x / (x - end) * (positions[to + 1]! - y));
    }
  return top;
}

function checkForm(
  part: IAutoMoviePartAssembly,
  piece: string,
  control: string,
  site: string,
  expected: (value: number) => number,
  detail: "low" | "high",
): void {
  const compiler = new AutoMovieCompiler();
  try {
    const model = requireArchetypeFixture(compiler.model.compile(A.model("equipment", A.use(part, { detail }))));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, {
      tables: ["site", "mesh"], sites: [site],
    }));
    const bodies = model.model.parts.filter(({ id, name }) =>
      name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`));
    assert.ok(bodies.length > 0, piece);
    for (const value of [0, 0.5, 1, 0]) {
      const state = { [`${piece}:${control}`]: [value] };
      const { frame } = requireArchetypeFixture(reader.read({ type: "site", state, id: site, placement }));
      assertNear(frame.translation.y, expected(value), `${site} at ${value}`);
      const samples = reader.batch(bodies.map(({ id }) => ({ type: "mesh" as const, part: id, state })));
      let bottom = Infinity;
      let top = -Infinity;
      for (const sample of samples) {
        const { mesh } = requireArchetypeFixture(sample);
        if (site === "top") {
          top = Math.max(top, centreHeight(mesh));
          continue;
        }
        for (let i = 0; i < mesh.positions.length; i += 3) {
          bottom = Math.min(bottom, mesh.positions[i + 1]!);
          top = Math.max(top, mesh.positions[i + 1]!);
        }
      }
      if (site === "top") assertNear(top, frame.translation.y, `${piece} bearing face`);
      else {
        assertNear(bottom, 0.002, "cloth on tail");
        assertNear(top, 2 * frame.translation.y - 0.002, "roll crown");
      }
    }
  } finally {
    compiler.close();
  }
}

for (const detail of ["low", "high"] as const) {
  test(`the ${detail} stretcher carries its patient on the sagging canvas`, () =>
    checkForm(Clinical.part({ kind: "stretcher", thickness: 0.008, sag: 0.04 }),
      "canvas", "load", "top", (load) => 0.123 - load * 0.04, detail));

  test(`the ${detail} bandage roll stays tangent to its tail as it unwinds`, () =>
    checkForm(Clinical.part({ kind: "bandageRoll", diameter: 0.1, coreDiameter: 0.02, tailThickness: 0.002 }),
      "roll", "unwound", "rollCore", (unwound) => 0.052 - unwound * 0.038, detail));

  test(`the ${detail} hammock carries its load on the moving cloth`, () =>
    checkForm(Hammock.part({ barHeight: 1, bedThickness: 0.008, sag: 0.2, laden: 0.36 }),
      "cloth", "load", "top", (load) => 0.804 - load * 0.16, detail));
}
