import {
  AutoMovieGeometryPhysicalHullFaces,
  AutoMovieGeometryPhysics,
} from "@automovie/geometry";
import { AutoMovieCoreKinematics } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieHumanCanonicalBody, IAutoMovieHumanCanonicalSolids, IAutoMovieResolveHumanoidRingModules, IAutoMovieVector3 } from "@automovie/interface";

import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { humanCanonicalBodyPrepare } from "../canonical-body/humanCanonicalBodyPrepare";
import { humanCanonicalBodyPrepareDisplay } from "../canonical-body/humanCanonicalBodyPrepareDisplay";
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
        ...(joint.wristRadius === undefined ? {} : { wristRadius: joint.wristRadius }),
        ...(joint.section === undefined ? {} : { section: joint.section }),
        ...(joint.heel === undefined ? {} : { heel: humanCanonicalBodyVector(joint.heel) }),
        ...(joint.heelMiddle === undefined ? {} : { heelMiddle: humanCanonicalBodyVector(joint.heelMiddle) }),
        ...(joint.heelBreadth === undefined ? {} : { heelBreadth: joint.heelBreadth }),
        ...(joint.ballMiddle === undefined ? {} : { ballMiddle: humanCanonicalBodyVector(joint.ballMiddle) }),
        ...(joint.ballBreadth === undefined ? {} : { ballBreadth: joint.ballBreadth }),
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

  test("keeps the display silhouette when hulls split or change centroid frames", (): void => {
    // JoltPhysics 7f019b736a52, ConvexHullShape::HullNoConvex::GetSupport.
    // With no added margin the extreme projection is a vertex projection.
    // Read both sides of each axis and two obliques to expose swapped frames.
    const directions: IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 1, y: 2, z: 3 },
      { x: -3, y: 1, z: 2 },
    ];
    const display: IAutoMovieHumanCanonicalBody.IDisplay = humanCanonicalBodyPrepareDisplay(body);
    const byBone: Map<string, IAutoMovieVector3[]> = new Map();
    for (const solid of solids) {
      const id: string = moduleOf(solid);
      const vertices: IAutoMovieVector3[] = byBone.get(id) ?? [];
      for (const p of solid.points)
        vertices.push({
          x: p.z + solid.centre.z,
          y: p.y + solid.centre.y,
          z: p.x + solid.centre.x,
        });
      byBone.set(id, vertices);
    }
    for (const module of AutoMovieCoreKinematics.resolveAutoMovieHumanoidRingModules(display.bones)) {
      if (HUMAN_CANONICAL_SOLIDS_DIGIT.test(module.bone)) continue;
      const drawn: IAutoMovieVector3[] = module.rings.flatMap(
        (ring: IAutoMovieResolveHumanoidRingModules.IRing): IAutoMovieVector3[] => ring.points,
      );
      if (module.pole !== null) drawn.push(module.pole);
      if (module.basePole !== undefined) drawn.push(module.basePole);
      const colliding: IAutoMovieVector3[] | undefined = byBone.get(module.bone);
      assert.ok(colliding, module.bone);
      for (const d of directions) {
        function project(p: IAutoMovieVector3): number {
          return p.x * d.x + p.y * d.y + p.z * d.z;
        }
        const expected: number[] = drawn.map(project);
        const actual: number[] = colliding.map(project);
        // Binary64 roundoff from restoring metre-scale points and projecting.
        assert.ok(Math.abs(Math.max(...expected) - Math.max(...actual)) < 1e-12, module.bone);
        assert.ok(Math.abs(Math.min(...expected) - Math.min(...actual)) < 1e-12, module.bone);
      }
    }
  });

  test("stores each hull's points about its own centroid with its volume and principal moments", () => {
    for (const solid of solids) {
      assert.ok(solid.volume > 0, solid.id);
      const mass: ReturnType<typeof AutoMovieGeometryPhysics.hullFacesMass> = AutoMovieGeometryPhysics.hullFacesMass(
        AutoMovieGeometryPhysicalHullFaces.build(solid.points),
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
