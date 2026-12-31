import { AutoMovieCompiler } from "@automovie/compiler";
import type { AutoMoviePhysicsDressing } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { useHumanTestSharedStore } from "../../../internal/test/skin-rig/useHumanTestSharedStore";
import { fitHumanUnderwear } from "./fitHumanUnderwear";

useHumanTestSharedStore();

test("a sports set is fitted on an adult without a fault and covers its wearer at rest", (): void => {
  const prepared: string[] = [];
  const skin = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman, {
    observe({ name, type }): void {
      if ((type === "execute" || type === "reuse") &&
        (name === "human.test.masterSurface" || name === "human.test.masterSkin")) prepared.push(name);
    },
  });
  assert.deepEqual(prepared, ["human.test.masterSurface", "human.test.masterSkin"]);
  const work: string[] = [];
  const reads: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ name, type }): void {
      if (type === "execute" || type === "reuse") {
        work.push(name);
        if (name === "human.bearing" || name === "human.worn") reads.push(`${type} ${name}`);
      }
    },
  });
  try {
    const fit = fitHumanUnderwear(skin, { top: "bra", bottom: "boxerBriefs", color: "#124155" }, compiler);
    assert.ok(fit.success, fit.success ? "" : fit.errors.map(({ reason }) => reason).join("\n"));
    const { layers } = fit.value;
    const update: AutoMoviePhysicsDressing.UpdateDressing = fit.value.update;
    assert.deepEqual(layers.map(({ name }) => name), ["boxerBriefs", "bra"]);
    assert.equal(work.filter((name) => name === "human.layers").length, 1);
    assert.equal(work.filter((name) => name === "garment.cut").length, 2);
    const draw = layers.map(({ positions }) => new Float32Array(positions.length));
    const instance = skin.instantiate();
    try {
      // At rest each separate surface lies as its part is stated.
      const separate = new Set((skin.model.rig?.rig.links ?? []).flatMap(({ solids }) => solids.flatMap(({ kind, id }) => kind === "mesh" ? [id] : [])));
      const surface: Float64Array = instance.positions();
      const descriptions: string[] = [];
      const report = update(
        surface, draw, false,
        new Map(skin.model.parts.flatMap(({ id, geometry }) => separate.has(id) && geometry.type === "mesh" ? [[id, geometry.mesh.positions]] : [])),
        undefined, descriptions,
      );
      // Distinguish a change in the drawing from a gap already present at placement.
      const changed = report.success ? [] : layers.flatMap(({ name, positions }, i) => {
        const index = positions.findIndex((value, k) => !Object.is(Math.fround(value), draw[i]![k]));
        return index < 0 ? [] : [{
          name, vertex: Math.floor(index / 3), axis: "xyz"[index % 3],
          placed: positions[index], drawn: draw[i]![index],
        }];
      });
      const first: number = report.success ? -1 : surface.findIndex((value, i) => !Object.is(value, skin.bodyMesh.positions[i]));
      const detail: string | undefined = report.success ? undefined : JSON.stringify({
        reads, descriptions,
        skin: first < 0 ? "unchanged" : {
          vertex: Math.floor(first / 3), axis: "xyz"[first % 3],
          rest: skin.bodyMesh.positions[first], posed: surface[first],
        },
        changed, report,
      });
      assert.deepEqual({
        changed, findings: report.findings ?? [], failed: report.regions.filter(({ success }) => !success),
      }, { changed: [], findings: [], failed: [] }, detail);
      assert.ok(report.success);
      for (const [i, layer] of layers.entries()) assert.deepEqual(draw[i], Float32Array.from(layer.positions));
      assert.deepEqual(report.regions.map(({ name }) => name).sort(), ["chest", "pelvis"]);
      for (const region of report.regions) {
        assert.ok(region.required > 0, region.name);
        assert.equal(region.reason, null);
        assert.equal(region.uncovered, 0);
        assert.equal(region.unresolved, 0);
      }
      // Even a fully covered pose can carry an undecided sewing or settling result.
      assert.deepEqual(fit.warnings ?? [], []);
    } finally {
      instance.dispose();
    }
  } finally {
    compiler.close();
  }
}, 300_000);

test("an unmeasurable waist starts no placement in the supplied session", (): void => {
  const work: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ name, type }): void {
      if (type === "execute" || type === "reuse") work.push(name);
    },
  });
  try {
    const { skin } = bindHumanTube(false);
    assert.throws(() => fitHumanUnderwear(skin, {
      top: "bra", bottom: "boxerBriefs", color: "#124155",
    }, compiler), /Cannot measure the wearer/u);
    assert.deepEqual(work, []);
  } finally {
    compiler.close();
  }
});
