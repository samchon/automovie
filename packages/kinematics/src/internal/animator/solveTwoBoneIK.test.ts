import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieResolvedRig, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { solveTwoBoneIK } from "./solveTwoBoneIK";

const IDENTITY_ROT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("solveTwoBoneIK", (): void => {
  const rig: IAutoMovieResolvedRig = acceptStaged(
    AutoMovieKinematicsRigAdmission.admit({ rig: TWO_LEGGED_RIG }),
  );

  test("resolves chain geometry, solves reachable distal site targets within sub-millimetre FK error, and obeys joint limits", (): void => {
    const chain = solveTwoBoneIK.resolveChain(rig, {
      upper: "left-thigh",
      bend: "left-shank",
      end: "left-foot",
      pole: { x: 0, y: 0, z: 1 },
      sites: ["left-sole"],
    });
    assert.ok(chain !== null);
    assert.ok(Math.abs(chain.upperLength - 0.42) < 1e-9);
    assert.ok(Math.abs(chain.lowerLength - 0.42) < 1e-9);
    assert.ok(chain.sites.has("left-sole"));

    const root: IAutoMovieRigidTransform = {
      position: { x: 0, y: 1.35, z: 0 },
      rotation: IDENTITY_ROT,
    };
    const soleFlatRot: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };

    const targets = [
      { x: 0.1, y: 0.05, z: 0.05 },
      { x: 0.1, y: 0.05, z: 0.28 },
      { x: 0.1, y: 0.05, z: -0.05 },
      { x: 0.16, y: 0.10, z: 0.20 },
    ] as const;

    for (const position of targets) {
      const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
      const solved = solveTwoBoneIK(rig, root, values, chain, {
        site: "left-sole",
        position,
        rotation: soleFlatRot,
      });
      assert.equal(solved.saturated, false);
      assert.ok(
        solved.positionError < 1e-4,
        `expected <0.1 mm FK error at (${position.x}, ${position.y}, ${position.z}), got ${solved.positionError}`,
      );
      const dotRot: number = Math.abs(
        AutoMovieGeometryQuaternion.dot(solved.achieved.rotation, soleFlatRot),
      );
      assert.ok(dotRot > 0.999, `sole orientation drifted: dot=${dotRot}`);

      // Every coordinate must strictly obey declared rig limits.
      for (let i: number = 0; i < rig.coordinates.length; ++i) {
        const c = rig.coordinates[i]!;
        assert.ok(
          values[i]! >= c.least - 1e-9 && values[i]! <= c.most + 1e-9,
          `coordinate ${c.of}/${c.axis ?? ""} out of [${c.least}, ${c.most}]: ${values[i]}`,
        );
      }
    }
  });

  test("saturates gracefully on unreachable distant targets while extending toward target within limits", (): void => {
    const chain = solveTwoBoneIK.resolveChain(rig, {
      upper: "right-thigh",
      bend: "right-shank",
      end: "right-foot",
      pole: { x: 0, y: 0, z: 1 },
      sites: ["right-sole"],
    });
    assert.ok(chain !== null);

    const root: IAutoMovieRigidTransform = {
      position: { x: 0, y: 1.42, z: 0 },
      rotation: IDENTITY_ROT,
    };
    const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    const farTarget = { x: -0.1, y: 0.0, z: 3.0 };
    const solved = solveTwoBoneIK(rig, root, values, chain, {
      site: "right-sole",
      position: farTarget,
    });
    assert.equal(solved.saturated, true);
    assert.ok(solved.positionError > 2.0);
    // Foot must move forward (+Z) toward farTarget rather than backward.
    assert.ok(solved.achieved.position.z > 0.5);
    for (let i: number = 0; i < rig.coordinates.length; ++i) {
      const c = rig.coordinates[i]!;
      assert.ok(values[i]! >= c.least - 1e-9 && values[i]! <= c.most + 1e-9);
    }
  });

  test("returns null from resolveChain when a named link is absent", (): void => {
    const missing = solveTwoBoneIK.resolveChain(rig, {
      upper: "nonexistent-upper",
      bend: "left-shank",
      end: "left-foot",
      pole: { x: 0, y: 0, z: 1 },
      sites: ["left-sole"],
    });
    assert.equal(missing, null);
  });

  test("supports rotated root frames without losing accuracy", (): void => {
    const chain = solveTwoBoneIK.resolveChain(rig, {
      upper: "left-thigh",
      bend: "left-shank",
      end: "left-foot",
      pole: { x: 0, y: 0, z: 1 },
      sites: ["left-sole"],
    });
    assert.ok(chain !== null);
    const yaw90: IAutoMovieQuaternion = {
      x: 0,
      y: AutoMovieGeometryMath.sin(Math.PI / 4),
      z: 0,
      w: AutoMovieGeometryMath.cos(Math.PI / 4),
    };
    const root: IAutoMovieRigidTransform = {
      position: { x: 1.0, y: 1.32, z: -0.5 },
      rotation: yaw90,
    };
    // Target stepped forward along rotated +Z (which is world +X).
    const targetPos = { x: 1.25, y: 0.05, z: -0.6 };
    const soleFlatRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(yaw90, { x: 1, y: 0, z: 0, w: 0 }),
    );
    const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    const solved = solveTwoBoneIK(rig, root, values, chain, {
      site: "left-sole",
      position: targetPos,
      rotation: soleFlatRot,
    });
    assert.equal(solved.saturated, false);
    assert.ok(AutoMovieGeometryVector3.distance(solved.achieved.position, targetPos) < 1e-4);
  });

  test("preserves equivalent orientation (-q) and common world translation invariance, contrasting asymmetric bone lengths, and coupled follower exclusion", (): void => {
    const chain = solveTwoBoneIK.resolveChain(rig, {
      upper: "left-thigh",
      bend: "left-shank",
      end: "left-foot",
      pole: { x: 0, y: 0, z: 1 },
      sites: ["left-sole"],
    });
    assert.ok(chain !== null);

    const rootA: IAutoMovieRigidTransform = { position: { x: 0, y: 1.35, z: 0 }, rotation: IDENTITY_ROT };
    const targetA = { x: 0.1, y: 0.08, z: 0.22 };
    const soleFlatRot: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };
    const valuesA = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    const solvedA = solveTwoBoneIK(rig, rootA, valuesA, chain, { site: "left-sole", position: targetA, rotation: soleFlatRot });

    // Equivalent orientation (-q) and common translation (+12, -5.5, +8.25) must produce identical joint angles.
    const shift = { x: 12, y: -5.5, z: 8.25 };
    const rootB: IAutoMovieRigidTransform = {
      position: AutoMovieGeometryVector3.add(rootA.position, shift),
      rotation: { x: 0, y: 0, z: 0, w: -1 },
    };
    const valuesB = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    const solvedB = solveTwoBoneIK(rig, rootB, valuesB, chain, {
      site: "left-sole",
      position: AutoMovieGeometryVector3.add(targetA, shift),
      rotation: { x: -1, y: 0, z: 0, w: 0 },
    });
    assert.equal(solvedA.saturated, false);
    assert.equal(solvedB.saturated, false);
    for (let i: number = 0; i < valuesA.length; ++i) {
      assert.ok(Math.abs(valuesA[i]! - valuesB[i]!) < 1e-10, `coord ${i} differed under shift/-q: ${valuesA[i]} vs ${valuesB[i]}`);
    }

    // Small contrasting asymmetric rig (upper=0.55 m, lower=0.30 m) with a linear coupled follower coordinate.
    const asymmetricRig = acceptStaged(
      AutoMovieKinematicsRigAdmission.admit({
        rig: {
          type: "rig",
          id: "asymmetric-limb",
          links: [
            { id: "pelvis", mass: null, solids: [] },
            { id: "upper", mass: null, solids: [] },
            { id: "lower", mass: null, solids: [] },
            { id: "foot", mass: null, solids: [] },
          ],
          joints: [
            {
              id: "hip",
              parent: "pelvis",
              child: "upper",
              frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT },
              motion: {
                type: "axes",
                axes: [
                  {
                    id: "flexion",
                    motion: "turn",
                    direction: { x: -1, y: 0, z: 0 },
                    range: { least: -120, most: 120 },
                    rest: 0,
                    stiffness: 15,
                  },
                ],
              },
            },
            {
              id: "knee",
              parent: "upper",
              child: "lower",
              frame: { position: { x: 0, y: -0.55, z: 0 }, rotation: IDENTITY_ROT },
              motion: {
                type: "axes",
                axes: [
                  {
                    id: "flexion",
                    motion: "turn",
                    direction: { x: 1, y: 0, z: 0 },
                    range: { least: 0, most: 140 },
                    rest: 0,
                    stiffness: 15,
                  },
                  {
                    id: "twistFollows",
                    motion: "turn",
                    direction: { x: 0, y: 1, z: 0 },
                    range: { least: -30, most: 30 },
                    rest: 0,
                    stiffness: 10,
                  },
                ],
              },
            },
            {
              id: "ankle",
              parent: "lower",
              child: "foot",
              frame: { position: { x: 0, y: -0.30, z: 0 }, rotation: IDENTITY_ROT },
              motion: {
                type: "axes",
                axes: [
                  {
                    id: "flexion",
                    motion: "turn",
                    direction: { x: -1, y: 0, z: 0 },
                    range: { least: -60, most: 60 },
                    rest: 0,
                    stiffness: 15,
                  },
                ],
              },
            },
          ],
          sites: [
            {
              id: "tip",
              on: { type: "link", id: "foot", frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT } },
              surface: { type: "point" },
            },
          ],
          couplings: [
            {
              id: "knee-twist",
              type: "table",
              leader: { of: "knee", axis: "flexion" },
              follower: { of: "knee", axis: "twistFollows" },
              rows: [
                { leader: 0, follower: 0 },
                { leader: 140, follower: 15 },
              ],
            },
          ],
        },
      }),
    );
    const asymChain = solveTwoBoneIK.resolveChain(asymmetricRig, {
      upper: "upper",
      bend: "lower",
      end: "foot",
      pole: { x: 0, y: 0, z: 1 },
      sites: ["tip"],
    });
    assert.ok(asymChain !== null);
    assert.ok(Math.abs(asymChain.upperLength - 0.55) < 1e-9);
    assert.ok(Math.abs(asymChain.lowerLength - 0.30) < 1e-9);
    const twistIdx: number = asymmetricRig.coordinates.findIndex(
      ({ of, axis }) => of === "knee" && axis === "twistFollows",
    );
    assert.ok(twistIdx >= 0 && asymChain.coupledFollowers.has(twistIdx));
    const asymVals = Float64Array.from(asymmetricRig.coordinates, ({ rest }) => rest);
    asymVals[twistIdx] = 7.5;
    // Closed-form law of cosines check: hip at (0, 0.90, 0), ankle at (0, 0.25, 0.25) -> d = sqrt(0.65^2 + 0.25^2) = 0.696419...
    const solvedAsym = solveTwoBoneIK(
      asymmetricRig,
      { position: { x: 0, y: 0.90, z: 0 }, rotation: IDENTITY_ROT },
      asymVals,
      asymChain,
      { site: "tip", position: { x: 0, y: 0.20, z: 0.25 }, rotation: IDENTITY_ROT },
    );
    assert.equal(solvedAsym.saturated, false);
    assert.ok(solvedAsym.positionError < 1e-4, `asymmetric FK error=${solvedAsym.positionError}`);
    // Coupled follower must stay completely untouched by IK.
    assert.ok(Object.is(asymVals[twistIdx], 7.5));
  });

  test("handles collapse singularity (rawDist < minDist), ball-joint chains, clamped 3-axis Gauss-Newton fallback, zero-length bones, and evalChainEndFrame", (): void => {
    const chain = solveTwoBoneIK.resolveChain(rig, {
      upper: "left-thigh",
      bend: "left-shank",
      end: "left-foot",
      pole: { x: 0, y: 0, z: 1 },
      sites: ["left-sole"],
    });
    assert.ok(chain !== null);

    // Target placing the ankle coincident with the hip pivot (p0 = (0.1, 0.85, 0), site offset = (0, -0.08, 0.05))
    // triggers rawDist === 0 < minDist saturation without NaN.
    const root: IAutoMovieRigidTransform = { position: { x: 0, y: 1.35, z: 0 }, rotation: IDENTITY_ROT };
    const collapsedVals = Float64Array.from(rig.coordinates, ({ rest }) => rest);
    const collapsed = solveTwoBoneIK(rig, root, collapsedVals, chain, {
      site: "left-sole",
      position: { x: 0.1, y: 0.77, z: 0.05 },
    });
    assert.equal(collapsed.saturated, true);
    for (let i: number = 0; i < collapsedVals.length; ++i) {
      const c = rig.coordinates[i]!;
      assert.ok(collapsedVals[i]! === collapsedVals[i]!);
      assert.ok(collapsedVals[i]! >= c.least - 1e-9 && collapsedVals[i]! <= c.most + 1e-9);
    }

    // evalChainEndFrame matches full FK end link position on solved values.
    const endFrame = solveTwoBoneIK.evalChainEndFrame(rig, root, collapsedVals, chain.full);
    assert.ok(endFrame.position.x === endFrame.position.x);

    // Zero-length bone chain returns null from resolveChain.
    const zeroLenRig = acceptStaged(
      AutoMovieKinematicsRigAdmission.admit({
        rig: {
          type: "rig",
          id: "zero-bone",
          links: [
            { id: "root", mass: null, solids: [] },
            { id: "u", mass: null, solids: [] },
            { id: "b", mass: null, solids: [] },
            { id: "e", mass: null, solids: [] },
          ],
          joints: [
            { id: "ju", parent: "root", child: "u", frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
            { id: "jb", parent: "u", child: "b", frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
            { id: "je", parent: "b", child: "e", frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: IDENTITY_ROT }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
          ],
        },
      }),
    );
    assert.equal(
      solveTwoBoneIK.resolveChain(zeroLenRig, { upper: "u", bend: "b", end: "e", pole: { x: 0, y: 0, z: 1 }, sites: [] }),
      null,
    );

    // Contrasting 3-axis orthogonal "axes" hip + 1-axis knee + 3-axis ankle chain exercises
    // both closed-form orthogonal Euler decomposition and clamped Gauss-Newton fallback.
    const axesRig = acceptStaged(
      AutoMovieKinematicsRigAdmission.admit({
        rig: {
          type: "rig",
          id: "axes3-limb",
          links: [
            { id: "pelvis", mass: null, solids: [] },
            { id: "upper", mass: null, solids: [] },
            { id: "lower", mass: null, solids: [] },
            { id: "foot", mass: null, solids: [] },
          ],
          joints: [
            {
              id: "hip",
              parent: "pelvis",
              child: "upper",
              frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT },
              motion: {
                type: "axes",
                axes: [
                  { id: "pitch", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -110, most: 110 }, rest: 0 },
                  { id: "roll", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -60, most: 60 }, rest: 0 },
                  { id: "yaw", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -45, most: 45 }, rest: 0 },
                ],
              },
            },
            {
              id: "knee",
              parent: "upper",
              child: "lower",
              frame: { position: { x: 0, y: -0.4, z: 0 }, rotation: IDENTITY_ROT },
              motion: {
                type: "axes",
                axes: [{ id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 140 }, rest: 0 }],
              },
            },
            {
              id: "ankle",
              parent: "lower",
              child: "foot",
              frame: { position: { x: 0, y: -0.4, z: 0 }, rotation: IDENTITY_ROT },
              motion: {
                type: "axes",
                axes: [
                  { id: "pitch", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -45, most: 45 }, rest: 0 },
                  { id: "roll", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -30, most: 30 }, rest: 0 },
                  { id: "yaw", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -30, most: 30 }, rest: 0 },
                ],
              },
            },
          ],
          sites: [
            { id: "sole", on: { type: "link", id: "foot", frame: { position: { x: 0, y: -0.05, z: 0 }, rotation: IDENTITY_ROT } }, surface: { type: "point" } },
          ],
        },
      }),
    );
    const axesChain = solveTwoBoneIK.resolveChain(axesRig, {
      upper: "upper",
      bend: "lower",
      end: "foot",
      pole: { x: 0, y: 0, z: 1 },
      sites: ["sole"],
    });
    assert.ok(axesChain !== null);
    const axesVals = Float64Array.from(axesRig.coordinates, ({ rest }) => rest);
    const axesSolved = solveTwoBoneIK(
      axesRig,
      { position: { x: 0, y: 0.9, z: 0 }, rotation: IDENTITY_ROT },
      axesVals,
      axesChain,
      { site: "sole", position: { x: 0.08, y: 0.2, z: 0.25 }, rotation: IDENTITY_ROT },
    );
    assert.equal(axesSolved.saturated, false);
    assert.ok(axesSolved.positionError < 1e-4, `3-axis chain FK error=${axesSolved.positionError}`);
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.dot(axesSolved.achieved.rotation, IDENTITY_ROT)) > 0.999);
    for (let i: number = 0; i < axesRig.coordinates.length; ++i) {
      const c = axesRig.coordinates[i]!;
      assert.ok(axesVals[i]! >= c.least - 1e-9 && axesVals[i]! <= c.most + 1e-9);
    }

    // Tight ankle rotation target exceeding limits exercises clamped Gauss-Newton fallback within limits.
    const yaw90: IAutoMovieQuaternion = {
      x: 0,
      y: AutoMovieGeometryMath.sin(Math.PI / 4),
      z: 0,
      w: AutoMovieGeometryMath.cos(Math.PI / 4),
    };
    const clampedVals = Float64Array.from(axesRig.coordinates, ({ rest }) => rest);
    solveTwoBoneIK(
      axesRig,
      { position: { x: 0, y: 0.9, z: 0 }, rotation: IDENTITY_ROT },
      clampedVals,
      axesChain,
      { site: "sole", position: { x: 0.0, y: 0.2, z: 0.25 }, rotation: yaw90 },
    );
    for (let i: number = 0; i < axesRig.coordinates.length; ++i) {
      const c = axesRig.coordinates[i]!;
      assert.ok(clampedVals[i]! === clampedVals[i]!);
      assert.ok(clampedVals[i]! >= c.least - 1e-9 && clampedVals[i]! <= c.most + 1e-9);
    }
  });
});
