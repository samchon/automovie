import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMeshExtract, AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHammock } from "../household/AutoMovieArchetypeHammock";
import { AutoMovieArchetypeClinicalMedical } from "./AutoMovieArchetypeClinicalMedical";

const placement = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

/** The flat rest canvas can span the middle without a vertex there. */
function centreHeight({ positions, indices }: IAutoMovieMesh): number {
  const count = indices?.length ?? positions.length / 3;
  const triangles: number[][] = [];
  for (let i = 0; i < count; i += 3)
    triangles.push([indices?.[i] ?? i, indices?.[i + 1] ?? i + 1, indices?.[i + 2] ?? i + 2]);
  const midline = AutoMovieGeometryMeshExtract.projectParallelSections(positions, triangles, [0], 0);
  return Math.max(...midline.firstAxis[0]!.map(({ right }) => right));
}

function checkForm(
  part: IAutoMoviePartAssembly,
  piece: string,
  control: string,
  site: string,
  heights: readonly [number, number, number, number, number],
  detail: "low" | "high",
): void {
  const work: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") work.push(name);
    },
  });
  try {
    const model = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("equipment", AutoMovieArchetypePart.use(part, { detail }))));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, {
      tables: ["site", "mesh"], sites: [site],
    }));
    const bodies = model.model.parts.filter(({ id, name }) =>
      name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`));
    assert.ok(bodies.length > 0, piece);
    work.length = 0;
    // Read both limits, three intermediate poses and the return to rest.
    for (const index of [0, 1, 2, 3, 4, 0] as const) {
      const value = [0, 0.25, 0.5, 0.75, 1][index]!;
      const state = { [control]: [value] };
      const { frame } = requireArchetypeFixture(reader.read({ type: "site", state, id: site, placement }));
      assertNear(frame.translation.y, heights[index], `${site} at ${value}`);
      const samples = reader.batch(bodies.map(({ id }) => ({ type: "mesh" as const, part: id, state })));
      const canvas: number[] = [];
      let bottom = Infinity;
      let top = -Infinity;
      for (const sample of samples) {
        const { mesh } = requireArchetypeFixture(sample);
        if (piece === "canvas") {
          // Check the whole exterior across the boundaries between physical cells.
          const count = mesh.indices?.length ?? mesh.positions.length / 3;
          for (let i = 0; i < count; ++i) {
            const start = 3 * (mesh.indices?.[i] ?? i);
            canvas.push(mesh.positions[start]!, mesh.positions[start + 1]!, mesh.positions[start + 2]!);
          }
        }
        if (site === "top") {
          top = Math.max(top, centreHeight(mesh));
          continue;
        }
        for (let i = 0; i < mesh.positions.length; i += 3) {
          bottom = Math.min(bottom, mesh.positions[i + 1]!);
          top = Math.max(top, mesh.positions[i + 1]!);
        }
      }
      if (piece === "canvas") {
        const surface = AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology({
          positions: canvas, indices: null, normals: null, uvs: null, skin: null,
        });
        assert.ok(surface.watertight, JSON.stringify(surface));
        assertNear(surface.volume, 0.00836, "unbroken canvas");
      }
      if (site === "top") assertNear(top, frame.translation.y, `${piece} bearing face`);
      else {
        assertNear(bottom, 0.002, "cloth on tail");
        assertNear(top, 2 * frame.translation.y - 0.002, "roll crown");
      }
    }
    assert.deepEqual(work.filter((name) => name === "partModel.forms"), []);
  } finally {
    compiler.close();
  }
}

test("keeps two load aliases independent of each other and a mounting joint named load", () => {
  const bay = AutoMovieArchetypePart.assemble({
    base: "cot",
    uses: {
      cot: AutoMovieArchetypePart.use(AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", sag: 0.04 })),
      sling: AutoMovieArchetypePart.use(AutoMovieArchetypeHammock.part({ sag: 0.2, laden: 0.36 })),
    },
    joins: { load: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("cot", "base"), AutoMovieArchetypePart.ref("sling", "base"), [0, 0.2]) },
    controls: {
      lift: { joint: "load" },
      patient: AutoMovieArchetypePart.ref("cot", "load"),
      sleeper: AutoMovieArchetypePart.ref("sling", "load"),
    },
    ports: { support: AutoMovieArchetypePart.ref("sling", "base") },
  });
  const runs: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") runs.push(name);
    },
  });
  try {
    requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model("bay", AutoMovieArchetypePart.use(bay))]));
    const reader = requireArchetypeFixture(compiler.parts.prepare("bay", {
      ports: ["support"], controls: ["lift", "patient", "sleeper"],
    }));
    try {
      assert.ok(runs.includes("partModel.forms"), JSON.stringify(runs));
      runs.length = 0;
      for (const patient of [0, 0.25, 1, 0]) {
        const state = { patient, sleeper: 1 - patient, lift: 0.1 };
        const { values, ports } = requireArchetypeFixture(reader.pose(state));
        assert.deepEqual(values, state);
        assertNear(ports.support!.xyz[1], 0.1, "mount height");
      }
      assert.deepEqual(runs, []);
    } finally {
      reader.close();
    }
  } finally {
    compiler.close();
  }
});

for (const detail of ["low", "high"] as const) {
  test(`the ${detail} stretcher carries its patient on the sagging canvas`, () =>
    checkForm(AutoMovieArchetypeClinicalMedical.part({ kind: "stretcher", thickness: 0.008, sag: 0.04 }),
      "canvas", "canvas:load", "top", [0.123, 0.113, 0.103, 0.093, 0.083], detail));

  test(`the ${detail} bandage roll stays tangent to its tail as it unwinds`, () =>
    checkForm(AutoMovieArchetypeClinicalMedical.part({ kind: "bandageRoll", diameter: 0.1, coreDiameter: 0.02, tailThickness: 0.002 }),
      "roll", "unwound", "rollCore", [
        // At the quarters 18, 12 and 6 square centimetres times pi remain around the 1 cm bore.
        0.052, 0.002 + Math.sqrt(0.0019), 0.002 + Math.sqrt(0.0013), 0.002 + Math.sqrt(0.0007), 0.014,
      ], detail));

  test(`the ${detail} hammock carries its load on the moving cloth`, () =>
    checkForm(AutoMovieArchetypeHammock.part({ barHeight: 1, bedThickness: 0.008, sag: 0.2, laden: 0.36 }),
      "cloth", "cloth:load", "top", [0.804, 0.764, 0.724, 0.684, 0.644], detail));
}
