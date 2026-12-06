
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStageWeaponProp } from "../../props/AutoMovieArchetypeStageWeaponProp";
import { STAGE_SHAFT_UNITS } from "./STAGE_SHAFT_UNITS";
import { addOutlineStagePoleBladeProp } from "./addOutlineStagePoleBladeProp";

function builder(): AutoMovieArchetypeBuilder<AutoMovieArchetypeStageWeaponProp.Affordance, AutoMovieArchetypeStageWeaponProp.Dimension> {
  const made: AutoMovieArchetypeBuilder<AutoMovieArchetypeStageWeaponProp.Affordance, AutoMovieArchetypeStageWeaponProp.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "pole",
      material: "foam",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeStageWeaponProp.Dimension>("stageWeaponProp", STAGE_SHAFT_UNITS, undefined),
    });
  made.rod("shaft", 0.02, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
  return made;
}


function bounds(at: { x: number; y: number; z: number }, positions: readonly number[]): { min: number[]; max: number[] } {
  const min: number[] = [Infinity, Infinity, Infinity];
  const max: number[] = [-Infinity, -Infinity, -Infinity];
  for (let k: number = 0; k + 2 < positions.length; k += 3) {
    const point: number[] = [(positions[k] ?? Number.NaN) + at.x, (positions[k + 1] ?? Number.NaN) + at.y, (positions[k + 2] ?? Number.NaN) + at.z];
    for (let axis: number = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis] ?? Infinity, point[axis] ?? Number.NaN);
      max[axis] = Math.max(max[axis] ?? -Infinity, point[axis] ?? Number.NaN);
    }
  }
  return { min, max };
}

test("extrudes one cell between each adjacent pair of sections, 2.4% of the height thick", (): void => {
  const made = builder();
  addOutlineStagePoleBladeProp(made, "blade", [[0.5, -0.1, 0.1], [0.75, -0.2, 0.05], [1, 0, 0.02]], 2);
  const parts = made.build(1).parts;
  const expected = [
    { min: [-0.4, 1, -0.024], max: [0.2, 1.5, 0.024] },
    { min: [-0.4, 1.5, -0.024], max: [0.1, 2, 0.024] },
  ];
  for (const [k, box] of expected.entries()) {
    const part = parts.find((candidate): boolean => candidate.id === `blade-${k + 1}`);
    if (part?.geometry.type !== "mesh") assert.fail(`blade-${k + 1}`);
    const got = bounds(part.transform?.translation ?? { x: 0, y: 0, z: 0 }, part.geometry.mesh.positions);
    for (let axis: number = 0; axis < 3; axis++) {
      assert.ok(Math.abs((got.min[axis] ?? Number.NaN) - (box.min[axis] ?? Number.NaN)) <= 1e-12, `${k} min ${axis}`);
      assert.ok(Math.abs((got.max[axis] ?? Number.NaN) - (box.max[axis] ?? Number.NaN)) <= 1e-12, `${k} max ${axis}`);
    }
  }
  assert.equal(parts.some((part): boolean => part.id === "blade-3"), false);
});
