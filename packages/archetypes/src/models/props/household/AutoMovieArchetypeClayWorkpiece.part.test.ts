import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMoviePartReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeClayWorkpiece } from "./AutoMovieArchetypeClayWorkpiece";

test.each(["mound", "opened", "cylinder", "vessel"] as const)(
  "stands the %s clay workpiece at its reference height and mass",
  (kind) => {
    const ref = AutoMovieArchetypeClayWorkpiece.REFERENCE[kind];
    assertObjectPart(AutoMovieArchetypeClayWorkpiece.part({ kind }), {
      kg: ref.mass,
      size: [undefined, ref.height, undefined],
      tolerance: 5e-4,
    });
  },
);

test("places wheel mount, hollow floor and rim sites and exposes worked when later stages exist", () => {
  const vessel = AutoMovieArchetypeClayWorkpiece.REFERENCE.vessel;
  const staged = AutoMovieArchetypeClayWorkpiece.part({
    kind: "mound",
    later: [{ kind: "vessel", ...vessel }],
  });
  assert.ok("worked" in (staged.controls ?? {}));
  readObjects({ clay: AutoMovieArchetypeClayWorkpiece.part({ kind: "vessel" }) }, ({ site }) => {
    assertTriple(site("clay", "mount").at, [0, 0, 0], "wheel mount");
    assertTriple(site("clay", "mount").out, [0, -1, 0], "mount downward");
    assertTriple(site("clay", "inside").at, [0, vessel.floorThickness, 0], "hollow floor");
    assertTriple(
      site("clay", "rimTop").at,
      [0.25 * (vessel.rimDiameter + vessel.mouthDiameter), vessel.height, 0],
      "rim top",
    );
  });
});

for (const detail of ["low", "high"] as const)
  test(`the ${detail} clay wall and floor each keep their volume halfway through both draws`, () => {
    const compiler = new AutoMovieCompiler();
    let controls: IAutoMoviePartReader | undefined;
    try {
      const height = 0.16;
      const floor = 0.01;
      const clay = AutoMovieArchetypeClayWorkpiece.part({
        kind: "cylinder", height, floorThickness: floor,
        later: [{ stretchTo: 2 * height }, { stretchTo: height }],
      });
      requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model("clay", AutoMovieArchetypePart.use(clay, { detail }))]));
      const model = { type: "reference", target: "part-model", id: "clay" } as const;
      const { parts } = requireArchetypeFixture(compiler.model.product(model, { type: "scene" }));
      const pose = requireArchetypeFixture(compiler.parts.prepare("clay", {
        ports: [], controls: ["worked", "floorWorked"],
      }));
      controls = pose;
      const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["mesh"], sites: [] }));
      // Integrate the triangles independently of the hand sites. The wall and
      // floor must still meet even if their errors would cancel in the total.
      const measure = (worked: number) => {
        // Mesh queries take resolved channel values. Only the wall is commanded.
        const { values } = requireArchetypeFixture(pose.pose({ worked }));
        assert.equal(values["floorWorked"], worked);
        const state = { "wall:worked": [values["worked"]!], "floor:floorWorked": [values["floorWorked"]!] };
        const answers = reader.batch(parts.map(({ id }) => ({ type: "mesh" as const, part: id, state })));
        const shell = () => ({ volume: 0, low: Infinity, high: -Infinity });
        const base = shell();
        const wall = shell();
        for (const [i, answer] of answers.entries()) {
          const { mesh } = requireArchetypeFixture(answer);
          const { id } = parts[i]!;
          assert.match(id, /floor|wall/);
          const piece = id.includes("floor") ? base : wall;
          piece.volume += AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(mesh).volume;
          for (let j = 1; j < mesh.positions.length; j += 3) {
            piece.low = Math.min(piece.low, mesh.positions[j]!);
            piece.high = Math.max(piece.high, mesh.positions[j]!);
          }
        }
        const scale = 2 - Math.abs(1 - worked);
        assertTriple([base.low, base.high, wall.high], [0, floor * scale, height * scale], "formed clay", 1e-9);
        assert.ok(Math.abs(wall.low - base.high) < 1e-9, `wall meets floor at ${worked}`);
        assert.ok(base.volume > 0 && wall.volume > 0);
        return [base.volume, wall.volume];
      };
      const start = measure(0);
      for (const worked of [0.5, 1, 1.5, 2, 0])
        for (const [index, volume] of measure(worked).entries())
          assert.ok(Math.abs(volume - start[index]!) <= 1e-9, `piece ${index} at ${worked}: ${volume} m³`);
    } finally {
      controls?.close();
      compiler.close();
    }
  });

test.each([[0.16, 0.35], [0.17, 0.35], [0.17, 0.5]] as const)(
  "the hands follow a %d m vessel belly at %d of the wall height",
  (bellyDiameter, belly) => {
    const clay = AutoMovieArchetypeClayWorkpiece.part({ kind: "vessel", bellyDiameter, profile: { belly } });
    readObjects({ clay }, ({ site }) => {
      const y = 0.012 + 0.118 * belly;
      assertTriple(site("clay", "leftOuterWall").at, [bellyDiameter / 2, y, 0], "left hand");
      assertTriple(site("clay", "rightOuterWall").at, [-bellyDiameter / 2, y, 0], "right hand");
      assertTriple(site("clay", "inside").at, [0, 0.012, 0], "unchanged floor");
    });
    readPartPieces(clay, (extent) => assertNear(extent("wall").x.size, bellyDiameter, "widest ring"));
  },
);
