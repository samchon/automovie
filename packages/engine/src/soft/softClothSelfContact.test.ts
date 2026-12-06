import type { IAutoMovieProjectSoftClothSelfContact } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { softFurnishing } from "../../../../tooling/test-runner/src/support/render/softFurnishing";
import { softPanel } from "../../../../tooling/test-runner/src/support/engine/softPanel";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";
import { AutoMovieEngineSoftFurnishing } from "./AutoMovieEngineSoftFurnishing";

const SETTINGS: Pick<IAutoMovieProjectSoftClothSelfContact.IProps, "columns" | "rows" | "thickness" | "friction"> = {
  columns: 2,
  rows: 2,
  thickness: 0.05,
  friction: 0,
};
// A held triangle in z = 0 and a free vertex at (0.3, 0.3, 1).
const POSITION: Float64Array<ArrayBuffer> = new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0.3, 0.3, 1]);
const INVERSE_MASS: Float64Array<ArrayBuffer> = new Float64Array([0, 0, 0, 1]);

/** The free vertex's unconstrained prediction: through the triangle to (0.5, 0.3, -1). */
function swept(): Float64Array<ArrayBuffer> {
  const free: Float64Array<ArrayBuffer> = POSITION.slice();
  free[9] = 0.5;
  free[11] = -1;
  return free;
}

describe("AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact", (): void => {
  test("stops a vertex sweeping through a held triangle on its incident side", (): void => {
    const predicted = swept();
    const result = AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact(SETTINGS)({
      position: POSITION,
      predicted,
      inverseMass: INVERSE_MASS,
    });
    assert.ok(result.faces > 0 && result.swept > 0);
    // Two half-thicknesses above the face, without friction keeping its slide.
    assert.ok(nclose(predicted[11]!, 0.1, 1e-9));
    assert.ok(nclose(predicted[9]!, 0.5, 1e-9));
  });

  test("lets friction remove only the slide after contact", (): void => {
    const predicted = swept();
    AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact({ ...SETTINGS, friction: 1 })({
      position: POSITION,
      predicted,
      inverseMass: INVERSE_MASS,
    });
    // At the 0.1 m gap, 45% of the step has elapsed and x has moved 0.09 m.
    assert.ok(nclose(predicted[9]!, 0.39, 1e-9));
    assert.ok(nclose(predicted[11]!, 0.1, 1e-9));
  });

  test("separates two nonincident edges closer than the gap at their midpoints", (): void => {
    const crossed: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, -1, 0.05, 0, 1, 0.05);
    const separated: Float64Array = crossed.slice();
    const contact = AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact(SETTINGS)({
      position: crossed,
      predicted: separated,
      inverseMass: Float64Array.of(1, 1, 0, 0),
    });
    assert.deepEqual(contact, { faces: 0, edges: 1, swept: 0 });
    // Both movable ends take the full 0.05 m missing from the gap.
    assert.ok(nclose(separated[2]!, -0.05, 1e-9));
    assert.ok(nclose(separated[5]!, -0.05, 1e-9));
    assert.ok(nclose(separated[8]!, 0.05, 1e-9));
    assert.ok(nclose(separated[11]!, 0.05, 1e-9));
  });

  test("refuses a lattice without faces and a negative friction", (): void => {
    assert.throws(() => AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact({ ...SETTINGS, rows: 1 }));
    assert.throws(() => AutoMovieEngineSoftBody.prepareProjectSoftClothSelfContact({ ...SETTINGS, friction: -1 }));
  });

  test("runs the fold contact in a furnished sheet's first step and crosses without self-contact", (): void => {
    const dt: number = 1 / 64;
    const domain = softPanel({ columns: 2, rows: 2 });
    domain.rest = Array.from(POSITION);
    domain.anchors = [0, 1, 2].map((particle: number) => ({ id: `anchor-${particle}`, particle, position: null }));
    domain.solver.fixedStepDuration = dt;
    // Gravity that moves the free vertex 2 m down in one step.
    domain.solver.gravity = { x: 0, y: 0, z: -2 / (dt * dt) };
    domain.solver.stiffness = { structural: 0, shear: 0, bend: 0 };
    domain.contact = { thickness: SETTINGS.thickness, friction: SETTINGS.friction };
    domain.selfCollision = true;
    const frame = AutoMovieEngineSoftFurnishing.prepareLowerSoftFurnishing({
      furnishing: softFurnishing(),
      domain,
    })(dt);
    assert.equal(frame.analysis.status, "solved");
    assert.equal(frame.state?.step, 1);
    assert.ok(nclose(frame.state!.positions[11]!, 0.1, 1e-9));
    assert.ok(
      nclose(
        AutoMovieEngineSoftBody.prepareSimulateSoftBody({ ...domain, selfCollision: false })(1).positions[11]!,
        -1,
        1e-9,
      ),
    );
  });
});
