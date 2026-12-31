import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStairs } from "../architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeHandhold } from "../architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeRamp } from "../architecture/structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeBag } from "../props/container/AutoMovieArchetypeBag";
import { AutoMovieArchetypeBox } from "../props/container/AutoMovieArchetypeBox";
import { AutoMovieArchetypeDie } from "../props/equipment/AutoMovieArchetypeDie";
import { AutoMovieArchetypeEasel } from "../props/equipment/AutoMovieArchetypeEasel";
import { AutoMovieArchetypeFireExtinguisher } from "../props/equipment/AutoMovieArchetypeFireExtinguisher";
import { AutoMovieArchetypeHandcuffs } from "../props/equipment/AutoMovieArchetypeHandcuffs";
import { AutoMovieArchetypeStageWorm } from "../props/equipment/AutoMovieArchetypeStageWorm";
import { AutoMovieArchetypeTorch } from "../props/equipment/AutoMovieArchetypeTorch";
import { AutoMovieArchetypeStageCarriage } from "../weapons/AutoMovieArchetypeStageCarriage";
import { AutoMovieArchetypePart } from "./AutoMovieArchetypePart";

const wheel = (kg: number) => AutoMovieArchetypeStageCarriage.wheel({ radius: 0.6, boreRadius: 0.04, width: 0.09, kg });
const objects: Record<string, (kg: number) => IAutoMoviePartAssembly> = {
  die: (kg) => AutoMovieArchetypeDie.part({ kg }),
  easel: (kg) => AutoMovieArchetypeEasel.part({ kg }),
  extinguisher: (kg) => AutoMovieArchetypeFireExtinguisher.part({ kg }),
  cuffs: (kg) => AutoMovieArchetypeHandcuffs.part({ kg }),
  torch: (kg) => AutoMovieArchetypeTorch.part({ kg }),
  worm: (kg) => AutoMovieArchetypeStageWorm.part({ kg }),
  suitcase: (kg) => AutoMovieArchetypeBag.part({ kind: "suitcase", kg }),
  box: (kg) => AutoMovieArchetypeBox.part({ width: 0.44, height: 0.4, depth: 0.4, kg }),
  wheel,
  carriage: (kg) => AutoMovieArchetypeStageCarriage.create({
    track: 1.4, axleRadius: 0.04, chassisWidth: 0.32, chassisHeight: 0.24,
    chassisLength: 1.8, cradleHeight: 0.2, cradleLength: 0.9, cradleKg: 50,
    elevationRange: [-6, 14], wheelRadius: 0.6, wheelWidth: 0.09,
    leftWheel: wheel(40), rightWheel: wheel(40), kg,
  }),
};

const drawn: Record<string, (mass: number) => IAutoMoviePartAssembly> = {
  stairs: (mass) => AutoMovieArchetypeStairs.part({ steps: 4, riser: 0.15, tread: 0.3, width: 1.3, mass }),
  ramp: (mass) => AutoMovieArchetypeRamp.part({ slope: 1 / 12, rise: 0.6, width: 1, mass }),
  handhold: (mass) => AutoMovieArchetypeHandhold.part({ kind: "pole", mass }),
};

const limits: Readonly<Record<string, string>> = {
  stairs: "A positive mass per riser.",
  ramp: "A positive ramp mass.",
  handhold: "The handhold has a mass.",
};

for (const [name, build] of Object.entries({ ...objects, ...drawn }))
  test(`reports the stated mass of the ${name} independently of solid geometry`, () => {
    const compiler = new AutoMovieCompiler({ brands: types });
    try {
      const ref = { type: "reference", target: "part-model", id: name } as const;
      const measure = (kg: number) => {
        requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model(name, AutoMovieArchetypePart.use(build(kg)))]));
        return compiler.model.product(ref, { type: "properties" });
      };
      const kg = name === "carriage" ? 200 : 5;
      const valid = requireArchetypeFixture(measure(kg));
      assert.ok(valid !== null);
      assert.ok(Math.abs(valid.mass - (name === "stairs" ? 4 * kg : kg)) < 1e-9);
      for (const invalid of [0, -1]) {
        const result = measure(invalid);
        assert.ok(!result.success);
        const findings = result.errors.map((error) => ({
          path: error.path,
          reason: error.reason,
          producer: error.producer,
        }));
        if (Object.hasOwn(drawn, name))
          assert.ok(findings.some(({ path, reason }) =>
            path.endsWith(".mass") && reason.includes(limits[name]!)), JSON.stringify(findings));
        else
          assert.ok(findings.some(({ path, reason, producer }) =>
            producer === "model.mass" && path.endsWith(".totalKg") &&
            reason === `Expected positive totalKg in kilograms; received ${invalid} kg.`),
          JSON.stringify(findings));
      }
      assert.deepEqual(requireArchetypeFixture(measure(kg)), valid);
    } finally {
      compiler.close();
    }
  });
