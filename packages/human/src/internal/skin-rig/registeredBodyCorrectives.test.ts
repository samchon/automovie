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
  const points: Float64Array = registration.positions.subarray(0, 3);
  const reference = bindHumanBodyCorrectives(points, full, registration);
  assert.ok(reference.joints.some((row) => row.bone === "upperChest"));
  assert.ok(reference.joints.some((row) => row.parent === "upperChest"));
  let queries: number = 0;
  const counted: IHumanBodyTemplateRegistration = {
    ...registration,
    surface: {
      ...registration.surface,
      prepareReachedQuery(reached) {
        const query = registration.surface.prepareReachedQuery!(reached);
        return (...point): number => {
          ++queries;
          return query(...point);
        };
      },
    },
  };
  const retained = full.filter(({ bone }) => bone !== "upperChest");
  assert.throws(() => registeredBodyCorrectives(points, [], counted), /thoracic carrier/u);
  assert.equal(queries, 0);
  const result = registeredBodyCorrectives(points, retained, counted);
  assert.equal(queries, 1);
  assert.deepEqual(result.network, reference.network);
  assert.deepEqual(result.joints, reference.joints.map((row) => ({
    ...row,
    bone: row.bone === "upperChest" ? "chest" : row.bone,
    parent: row.parent === "upperChest" ? "chest" : row.parent,
  })));
  assert.deepEqual(result.turns, reference.turns);
});
