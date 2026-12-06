import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { crossingEquineLateral } from "./crossingEquineLateral";

function chain(x: number): readonly IAutoMovieVector3[] {
  return [0, 1, 2, 3, 4].map((k: number): IAutoMovieVector3 => ({ x, y: 1.2 - 0.3 * k, z: 0 }));
}

function pastern(id: string, radius: number): IAutoMovieModelPart {
  return { id, name: null, geometry: { type: "primitive", shape: { type: "capsule", radius, height: 0.1 } }, material: null, attachedBone: null, transform: null };
}

/** Fores 0.3 m apart with 0.03 m pasterns; hinds 0.32 m apart with 0.035 m pasterns. */
const LIMBS: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>> = {
  leftFore: chain(0.15),
  rightFore: chain(-0.15),
  leftHind: chain(0.16),
  rightHind: chain(-0.16),
};
const PARTS: readonly IAutoMovieModelPart[] = [
  pastern("leftForePastern", 0.03),
  pastern("rightForePastern", 0.025),
  pastern("leftHindPastern", 0.035),
  pastern("rightHindPastern", 0.03),
];

describe("crossingEquineLateral", (): void => {
  test("crosses nothing for figures that keep the tracks apart", (): void => {
    assert.equal(crossingEquineLateral([{ kind: "shoulder-in", from: 0, to: 10, blend: 1, yaw: 30 }], LIMBS, PARTS), undefined);
  });

  test("shifts a stepping hoof past its partner by the track width less the step's lateral travel", (): void => {
    const crossing = crossingEquineLateral([{ kind: "half-pass", from: 0, to: 10, blend: 1, yaw: -30 }], LIMBS, PARTS);
    assert.ok(crossing !== undefined);
    // A 0.4 m fore step at 30 degrees travels 0.2 m sideways.
    const fore = crossing(4, 5, 0.4, true);
    assert.equal(fore?.toward, 1);
    assert.ok(nclose(fore?.shift ?? NaN, 0.3 - 0.2 + 2 * 0.03, 1e-12));
    const hind = crossing(4, 5, -0.4, false);
    assert.ok(nclose(hind?.shift ?? NaN, 0.32 - 0.2 + 2 * 0.035, 1e-12));
  });

  test("scales the shift by the figure's entry and needs none outside it", (): void => {
    const crossing = crossingEquineLateral([{ kind: "leg-yield", from: 0, to: 10, blend: 2, yaw: 20 }], LIMBS, PARTS);
    assert.ok(crossing !== undefined);
    assert.equal(crossing(-1, 0, 0.4, true), undefined);
    assert.equal(crossing(10.5, 11, 0.4, true), undefined);
    assert.equal(crossing(4, 6, 0, true)?.toward, -1);
    // At the entry's midpoint the yaw is half: no lateral travel without a step.
    assert.ok(nclose(crossing(0.5, 1.5, 0, true)?.shift ?? NaN, 0.5 * (0.3 + 0.06), 1e-12));
  });

  test("refuses a pastern with no radius", (): void => {
    const boxed: IAutoMovieModelPart[] = [...PARTS.slice(1), { ...pastern("leftForePastern", 0), geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } } }];
    assert.throws(() => crossingEquineLateral([{ kind: "leg-yield", from: 0, to: 1, blend: 0.2, yaw: 10 }], LIMBS, boxed), RangeError);
  });
});
