import { AutoMovieEnginePhysicalHullFaces, AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieHumanCanonicalBody, IAutoMovieHumanCanonicalSolids } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCanonicalBodyPrepare } from "../canonical-body/humanCanonicalBodyPrepare";
import { humanCanonicalBodyVector } from "../canonical-body/humanCanonicalBodyVector";
import { HUMAN_CANONICAL_SOLIDS_DIGIT } from "./HUMAN_CANONICAL_SOLIDS_DIGIT";
import { humanCanonicalSolidsBuild } from "./humanCanonicalSolidsBuild";

describe("humanCanonicalSolidsBuild", () => {
  const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(M_AVERAGE.params, { id: "m-average", mass: M_AVERAGE.mass });
  const joints: Map<string, IAutoMovieHumanCanonicalSolids.IJoint> = new Map(
    body.joints.map((joint: IAutoMovieHumanCanonicalBody.IJoint): [string, IAutoMovieHumanCanonicalSolids.IJoint] => [
      joint.bone,
      {
        parent: joint.parent,
        carrier: joint.carrier,
        position: humanCanonicalBodyVector(joint.position),
        tip: joint.tip === null ? null : humanCanonicalBodyVector(joint.tip),
        radius: joint.radius,
        ...(joint.heel === undefined ? {} : { heel: humanCanonicalBodyVector(joint.heel) }),
      },
    ]),
  );
  const solids: IAutoMovieHumanCanonicalSolids.ISolid[] = humanCanonicalSolidsBuild(joints);
  const moduleOf = (solid: IAutoMovieHumanCanonicalSolids.ISolid): string => solid.id.replace(/\.\d+$/, "");

  test("leaves the hand's phalanges to their capsules", () => {
    assert.ok(solids.length > 0);
    assert.ok(solids.every((solid: IAutoMovieHumanCanonicalSolids.ISolid): boolean => !HUMAN_CANONICAL_SOLIDS_DIGIT.test(moduleOf(solid))));
    assert.ok([...joints.keys()].some((bone: string): boolean => HUMAN_CANONICAL_SOLIDS_DIGIT.test(bone)));
  });

  test("keeps each piece on its module's rig carrier, a split module's pieces numbered in order", () => {
    const pieces: Map<string, string[]> = new Map();
    for (const solid of solids) {
      const bone: string = moduleOf(solid);
      const joint: IAutoMovieHumanCanonicalSolids.IJoint | undefined = joints.get(bone);
      assert.ok(joint !== undefined, solid.id);
      assert.equal(solid.carrier, joint.carrier, solid.id);
      pieces.set(bone, [...(pieces.get(bone) ?? []), solid.id]);
    }
    for (const [bone, ids] of pieces)
      assert.deepEqual(ids, ids.length === 1 ? [bone] : ids.map((_: string, index: number): string => `${bone}.${index}`));
  });

  test("stores each hull's points about its own centroid with its volume and principal moments", () => {
    for (const solid of solids) {
      assert.ok(solid.volume > 0, solid.id);
      const mass: ReturnType<typeof AutoMovieEnginePhysics.hullFacesMass> = AutoMovieEnginePhysics.hullFacesMass(
        AutoMovieEnginePhysicalHullFaces.build(solid.points),
      );
      assert.ok(Math.hypot(mass.centerOfMass.x, mass.centerOfMass.y, mass.centerOfMass.z) < 1e-12, solid.id);
      assert.ok(Math.abs(mass.volume - solid.volume) < 1e-12 * solid.volume, solid.id);
    }
  });

  test("builds mirror pieces of a symmetric body with equal volumes", () => {
    const volume: Map<string, number> = new Map(solids.map((solid: IAutoMovieHumanCanonicalSolids.ISolid): [string, number] => [solid.id, solid.volume]));
    let pairs: number = 0;
    for (const [id, left] of volume) {
      if (!id.startsWith("left")) continue;
      const right: number | undefined = volume.get(`right${id.slice(4)}`);
      assert.ok(right !== undefined, id);
      assert.ok(Math.abs(left - right) < 1e-9 * left, id);
      ++pairs;
    }
    assert.ok(pairs > 0);
  });
});
