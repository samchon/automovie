import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindHumanBodyCorrectives } from "../body-correctives/bindHumanBodyCorrectives";
import { HUMAN_BODY_WEIGHTS_SOMA as donor } from "../body-weights/HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightBinding } from "../body-weights/IHumanBodyWeightBinding";
import { createHumanBodyWeightDenseRows } from "../body-weights/createHumanBodyWeightDenseRows";
import { registerHumanBodyTemplate } from "../body-weights/registerHumanBodyTemplate";
import { registeredBodyCorrectives } from "./registeredBodyCorrectives";

test("one thoracic carrier preserves the donor's ordered rest factors and child inputs", (): void => {
  const target: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map();
  const full: IAutoMovieResolvedBone[] = [];
  for (const bone of Object.keys(donor.landmarks) as AutoMovieHumanoidBone[]) {
    const position: AutoMovieVector3Tuple = donor.landmarks[bone]!;
    const [x, y, z] = position;
    if (bone !== "upperChest") target.set(bone, position);
    // A rigid chest and upper chest share a half-turn, so replacing the
    // missing rest rotation with identity would change both input factors.
    const rotation: IAutoMovieQuaternion = bone === "chest" || bone === "upperChest"
      ? { x: 1, y: 0, z: 0, w: 0 }
      : { x: 0, y: 0, z: 0, w: 1 };
    full.push({ bone, worldPosition: { x, y, z }, localRotation: rotation, worldRotation: rotation });
  }
  const registration: IHumanBodyTemplateRegistration = registerHumanBodyTemplate(donor, target);
  const count: number = registration.positions.length / 3;
  // The registered template is its own skin.
  const skin: IHumanBodyWeightBinding = {
    positions: registration.positions,
    normals: registration.normals,
    indices: registration.template.indices,
    jointPositions: target,
    coincident: Int32Array.from({ length: count }, (_: unknown, v: number) => v),
    palette: donor.palette,
    paletteIndex: new Map(),
    boneIndices: new Int32Array(4 * count),
    weights: new Float64Array(4 * count),
    rows: createHumanBodyWeightDenseRows(count),
  };
  const reference = bindHumanBodyCorrectives(skin, full, registration);
  assert.ok(reference.joints.some((row) => row.bone === "upperChest"));
  assert.ok(reference.joints.some((row) => row.parent === "upperChest"));
  const retained = full.filter(({ bone }) => bone !== "upperChest");
  assert.throws(() => registeredBodyCorrectives(skin, [], registration), /thoracic carrier/u);
  const result = registeredBodyCorrectives(skin, retained, registration);
  assert.deepEqual(result.places, reference.places);
  assert.deepEqual(result.network, reference.network);
  assert.deepEqual(result.joints, reference.joints.map((row) => ({
    ...row,
    bone: row.bone === "upperChest" ? "chest" : row.bone,
    parent: row.parent === "upperChest" ? "chest" : row.parent,
  })));
  assert.deepEqual(result.turns, reference.turns);
  assert.ok(reference.carriers.includes("upperChest"));
  assert.deepEqual(result.carriers, donor.joints.map(({ carrier }) =>
    carrier === "upperChest" ? "chest" : carrier));
});
