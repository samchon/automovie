import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieMark,
  IAutoMoviePose,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import {
  AutoMovieRenderHumanPolygon,
  AutoMovieRenderInspection,
} from "@automovie/render";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieHumanCanonicalBody } from "../../skeleton/body/AutoMovieHumanCanonicalBody";
import { F_AVERAGE_PARAMETERS } from "../F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../M_AVERAGE_PARAMETERS";
import { subjects as polygonSubjects } from "../polygonSubjects";
import { HUMAN_POLYGON_POSES } from "./HUMAN_POLYGON_POSES";
import type { IHumanPolygonAlignmentReport } from "./IHumanPolygonInspection";
import { compileHumanPolygonInspection } from "./compileHumanPolygonInspection";
import { deriveSyntheticPolygonBones } from "./deriveSyntheticPolygonBones";
import {
  HUMAN_POLYGON_MARK_KINDS,
  markHumanPolygonSkeleton,
} from "./markHumanPolygonSkeleton";
import {
  HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M,
  validatePolygonSkeletonAlignment,
} from "./validatePolygonSkeletonAlignment";

const TEST_LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/human/src/executable/polygon/polygonViewerAlignment.test.ts",
  line: 1,
  column: 1,
};

function buildMountedDrawing(
  declaration: IAutoMovieHumanInput,
  label: string,
): {
  compiled: ReturnType<typeof compileHumanPolygonInspection>;
  drawing: AutoMovieRenderHumanPolygon.IDrawing;
  root: THREE.Group;
  dispose: () => void;
} {
  const compiled = compileHumanPolygonInspection(declaration, label);
  const restRig = compiled.resolveRig();
  const drawing = AutoMovieRenderHumanPolygon.build({
    bones: [...compiled.bind],
    posed: compiled.displayPlacements(restRig),
  });
  const root: THREE.Group = new THREE.Group();
  root.matrixAutoUpdate = false;
  root.matrix.fromArray([...AutoMovieHumanCanonicalBody.REFLECTION]);
  root.add(drawing.object);
  root.updateMatrixWorld(true);
  return {
    compiled,
    drawing,
    root,
    dispose: (): void => {
      drawing.dispose();
      compiled.close();
    },
  };
}

describe("Human polygon-man visual debugging against the shared skeleton", (): void => {
  test("parameter-generated m-average and f-average polygon figures align with their shared skeletons across all articulated poses", (): void => {
    const cases: readonly (readonly [string, typeof M_AVERAGE_PARAMETERS])[] = [
      ["synthetic-m-average", M_AVERAGE_PARAMETERS],
      ["synthetic-f-average", F_AVERAGE_PARAMETERS],
    ];
    for (const [id, parameters] of cases) {
      const mounted = buildMountedDrawing(
        { type: "human", id, location: TEST_LOCATION, parameters },
        `Synthetic ${id}`,
      );
      try {
        // Verify clinical T-pose (shoulder abduction = 90 deg) and clinical
        // standing (arms down, 0 deg) projections from `human.kinematics` match
        // the exact same resolved shared skeleton poses.
        const clinicalT = mounted.compiled.kinematics({
          arms: {
            left: { shoulder: { abduction: 90 } },
            right: { shoulder: { abduction: 90 } },
          },
        });
        const restRig = mounted.compiled.resolveRig();
        const restJoints = mounted.compiled.resolveSharedJoints(restRig);
        const byName: Map<string, (typeof restJoints)[number]> = new Map(
          restJoints.map((j) => [j.bone, j]),
        );
        for (const placed of clinicalT.posed) {
          const expected = byName.get(placed.bone)!;
          const err: number = Math.hypot(
            placed.position.z - expected.position.x,
            placed.position.y - expected.position.y,
            placed.position.x - expected.position.z,
          );
          assert.ok(
            err <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M,
            `${id} clinical T-pose kinematics mismatch on ${placed.bone}: ${err} m`,
          );
        }

        const clinicalBent = mounted.compiled.kinematics({
          arms: {
            left: { shoulder: { abduction: 45, flexion: 30 }, elbow: { flexion: 90 } },
            right: { shoulder: { abduction: 90 } },
          },
          legs: {
            left: { hip: { flexion: 45 }, knee: { flexion: 60 } },
          },
        });
        const matchedRig = mounted.compiled.resolveRig({
          skeleton: mounted.compiled.humanoid.skeleton.id,
          root: null,
          joints: [
            { bone: "leftUpperArm", abduction: 45, flexion: 30, twist: null },
            { bone: "leftLowerArm", flexion: 90, abduction: null, twist: null },
            { bone: "rightUpperArm", abduction: 90, flexion: null, twist: null },
            { bone: "leftUpperLeg", flexion: 45, abduction: null, twist: null },
            { bone: "leftLowerLeg", flexion: 60, abduction: null, twist: null },
          ],
        });
        const matchedJoints = mounted.compiled.resolveSharedJoints(matchedRig);
        const matchedByName: Map<string, (typeof matchedJoints)[number]> = new Map(
          matchedJoints.map((j) => [j.bone, j]),
        );
        for (const placed of clinicalBent.posed) {
          const expected = matchedByName.get(placed.bone)!;
          const err: number = Math.hypot(
            placed.position.z - expected.position.x,
            placed.position.y - expected.position.y,
            placed.position.x - expected.position.z,
          );
          assert.ok(
            err <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M,
            `${id} clinical bent kinematics mismatch on ${placed.bone}: ${err} m`,
          );
        }

        let expectedParts: number | undefined;
        let expectedTriangles: number | undefined;
        for (const [index, entry] of HUMAN_POLYGON_POSES.entries()) {
          const pose: IAutoMoviePose = {
            skeleton: mounted.compiled.humanoid.skeleton.id,
            root: entry.pose.root,
            joints: entry.pose.joints,
          };
          const resolved = mounted.compiled.resolveRig(pose);
          mounted.drawing.setPose({
            posed: mounted.compiled.displayPlacements(resolved),
          });
          mounted.root.updateMatrixWorld(true);

          const joints = mounted.compiled.resolveSharedJoints(resolved);
          const report: IHumanPolygonAlignmentReport =
            validatePolygonSkeletonAlignment(
              id,
              entry.name,
              mounted.compiled,
              joints,
              mounted.drawing,
              index === 0 ? undefined : pose,
            );

          assert.deepEqual(report.failures, [], `${id}@${entry.name}`);
          assert.equal(report.allRingsOctagonal, true);
          assert.equal(report.flatShadedClay, true);
          assert.ok(report.emittedPartCount > 0);
          assert.ok(report.maxPivotErrorMetres <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M);
          assert.ok(report.maxBoneLengthDriftMetres <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M);
          assert.ok(report.maxModuleVertexErrorMetres <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M);
          if (expectedParts === undefined) {
            expectedParts = report.emittedPartCount;
            expectedTriangles = report.totalTriangles;
          } else {
            assert.equal(report.emittedPartCount, expectedParts);
            assert.equal(report.totalTriangles, expectedTriangles);
          }

          const marks: IAutoMovieMark[] = markHumanPolygonSkeleton(
            id,
            mounted.compiled,
            joints,
            mounted.drawing,
          );
          const kinds: Set<string> = new Set(marks.map((m) => m.kind));
          assert.ok(kinds.has("bone"));
          assert.ok(kinds.has("bone/tip"));
          assert.ok(kinds.has("joint"));
          assert.ok(kinds.has("polygon/pivot"));
          assert.ok(kinds.has("polygon/section"));
          assert.equal(kinds.has("polygon/pivot-error"), false);
        }
      } finally {
        mounted.dispose();
      }
    }
  });

  test("synthetic bones.T matches parameter baseline and propagates relative bone-length edits cleanly to skeleton and polygon figure", (): void => {
    const nominalBones = deriveSyntheticPolygonBones(
      M_AVERAGE_PARAMETERS,
      "m-average nominal",
    );
    const longArmBones = deriveSyntheticPolygonBones(
      M_AVERAGE_PARAMETERS,
      "m-average +120 mm leftUpperArm, +80 mm leftLowerArm",
      [
        { joint: "leftUpperArm", deltaMetres: 0.12 },
        { joint: "leftLowerArm", deltaMetres: 0.08 },
      ],
    );
    const longLegBones = deriveSyntheticPolygonBones(
      M_AVERAGE_PARAMETERS,
      "m-average +100 mm upperLegs",
      [
        { joint: "leftUpperLeg", deltaMetres: 0.1 },
        { joint: "rightUpperLeg", deltaMetres: 0.1 },
      ],
    );

    const paramMounted = buildMountedDrawing(
      { type: "human", id: "param-base", location: TEST_LOCATION, parameters: M_AVERAGE_PARAMETERS },
      "param-base",
    );
    const nominalMounted = buildMountedDrawing(
      { type: "human", id: "bones-nominal", location: TEST_LOCATION, bones: nominalBones },
      "bones-nominal",
    );
    const longArmMounted = buildMountedDrawing(
      { type: "human", id: "bones-long-arm", location: TEST_LOCATION, bones: longArmBones },
      "bones-long-arm",
    );
    const longLegMounted = buildMountedDrawing(
      { type: "human", id: "bones-long-legs", location: TEST_LOCATION, bones: longLegBones },
      "bones-long-legs",
    );

    try {
      const paramReport = validatePolygonSkeletonAlignment(
        "param-base",
        "t-pose",
        paramMounted.compiled,
        paramMounted.compiled.resolveSharedJoints(paramMounted.compiled.resolveRig()),
        paramMounted.drawing,
      );
      const nomJoints = nominalMounted.compiled.resolveSharedJoints(
        nominalMounted.compiled.resolveRig(),
      );
      const nomReport = validatePolygonSkeletonAlignment(
        "bones-nominal",
        "t-pose",
        nominalMounted.compiled,
        nomJoints,
        nominalMounted.drawing,
      );
      const armJoints = longArmMounted.compiled.resolveSharedJoints(
        longArmMounted.compiled.resolveRig(),
      );
      const armReport = validatePolygonSkeletonAlignment(
        "bones-long-arm",
        "t-pose",
        longArmMounted.compiled,
        armJoints,
        longArmMounted.drawing,
      );
      const legJoints = longLegMounted.compiled.resolveSharedJoints(
        longLegMounted.compiled.resolveRig(),
      );
      const legReport = validatePolygonSkeletonAlignment(
        "bones-long-legs",
        "t-pose",
        longLegMounted.compiled,
        legJoints,
        longLegMounted.drawing,
      );

      for (const report of [paramReport, nomReport, armReport, legReport]) {
        assert.deepEqual(report.failures, [], report.subject);
        assert.equal(report.allRingsOctagonal, true);
        assert.equal(report.flatShadedClay, true);
      }

      // Primitive count and topology stay identical across nominal and edited bone lengths.
      assert.equal(nomReport.emittedPartCount, paramReport.emittedPartCount);
      assert.equal(armReport.emittedPartCount, nomReport.emittedPartCount);
      assert.equal(legReport.emittedPartCount, nomReport.emittedPartCount);
      assert.equal(armReport.totalTriangles, nomReport.totalTriangles);
      assert.equal(legReport.totalTriangles, nomReport.totalTriangles);

      // Every joint position and every polygon ring vertex in nominal bones.T
      // must match the parameter-generated figure within alignment tolerance
      // (guards against foot/midfoot length overshoot detaching the toes).
      const paramJoints = paramMounted.compiled.resolveSharedJoints(
        paramMounted.compiled.resolveRig(),
      );
      const paramJointMap = new Map(paramJoints.map((j) => [j.bone, j.position]));
      for (const joint of nomJoints) {
        const expected = paramJointMap.get(joint.bone)!;
        const err = Math.hypot(
          joint.position.x - expected.x,
          joint.position.y - expected.y,
          joint.position.z - expected.z,
        );
        assert.ok(
          err <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M,
          `nominal bones.T joint ${joint.bone} diverged from parameters by ${(err * 1000).toFixed(3)} mm`,
        );
      }
      const paramModMap = new Map(
        paramMounted.compiled.rings.modules.map((m) => [m.bone, m]),
      );
      for (const mod of nominalMounted.compiled.rings.modules) {
        const expected = paramModMap.get(mod.bone)!;
        assert.equal(mod.rings.length, expected.rings.length, mod.bone);
        for (let r = 0; r < mod.rings.length; r++) {
          const ring = mod.rings[r]!;
          const expRing = expected.rings[r]!;
          for (let p = 0; p < ring.points.length; p++) {
            const pt = ring.points[p]!;
            const expPt = expRing.points[p]!;
            const err = Math.hypot(pt.x - expPt.x, pt.y - expPt.y, pt.z - expPt.z);
            assert.ok(
              err <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M,
              `nominal bones.T ring vertex ${mod.bone}[${r}][${p}] diverged by ${(err * 1000).toFixed(3)} mm`,
            );
          }
        }
      }

      // Forefoot-to-toe continuity: all 5 toe roots on both feet must sit
      // inside/flush with the non-collapsed forefoot wedge across parameter
      // and bones.T (nominal, long-arm, long-legs) rigs.
      const fNominalMounted = buildMountedDrawing(
        {
          type: "human",
          id: "f-bones-nominal",
          location: TEST_LOCATION,
          bones: deriveSyntheticPolygonBones(F_AVERAGE_PARAMETERS, "f-average nominal"),
        },
        "f-bones-nominal",
      );
      try {
        for (const [label, mounted] of [
          ["param-base", paramMounted],
          ["bones-nominal", nominalMounted],
          ["bones-long-arm", longArmMounted],
          ["bones-long-legs", longLegMounted],
          ["f-bones-nominal", fNominalMounted],
        ] as const) {
          for (const side of ["left", "right"] as const) {
            const midfootMod = mounted.compiled.rings.modules.find(
              (m) => m.bone === `${side}Midfoot`,
            )!;
            const rearRing = midfootMod.rings[0]!;
            const foreRing = midfootMod.rings[midfootMod.rings.length - 1]!;
            assert.ok(
              foreRing.depth >= 0.008 && foreRing.breadth >= 0.03,
              `${label} ${side}Midfoot forefoot collapsed: depth=${(foreRing.depth * 1000).toFixed(2)} mm breadth=${(foreRing.breadth * 1000).toFixed(2)} mm`,
            );
            const minX = Math.min(...rearRing.points.map((p) => p.x));
            const maxX = Math.max(...foreRing.points.map((p) => p.x));
            const minY = Math.min(...foreRing.points.map((p) => p.y));
            const maxY = Math.max(...foreRing.points.map((p) => p.y));
            const minZ = Math.min(...foreRing.points.map((p) => p.z));
            const maxZ = Math.max(...foreRing.points.map((p) => p.z));
            for (const toe of [
              "HalluxProximal",
              "Toe2Proximal",
              "Toe3Proximal",
              "Toe4Proximal",
              "Toe5Proximal",
            ] as const) {
              const bone = mounted.compiled.bind.find((b) => b.bone === `${side}${toe}`)!;
              const [tx, ty, tz] = bone.position;
              assert.ok(
                tx >= minX - 0.002 && tx <= maxX + 0.002,
                `${label} ${side}${toe} longitudinal discontinuity: x=${tx.toFixed(4)} outside [${minX.toFixed(4)}, ${maxX.toFixed(4)}]`,
              );
              assert.ok(
                tz >= minZ - 0.002 && tz <= maxZ + 0.002,
                `${label} ${side}${toe} lateral discontinuity: z=${tz.toFixed(4)} outside [${minZ.toFixed(4)}, ${maxZ.toFixed(4)}]`,
              );
              assert.ok(
                ty >= minY - 0.002 && ty <= maxY + 0.002,
                `${label} ${side}${toe} vertical discontinuity: y=${ty.toFixed(4)} outside [${minY.toFixed(4)}, ${maxY.toFixed(4)}]`,
              );
            }
          }
        }
      } finally {
        fNominalMounted.dispose();
      }

      // Exact bone length deltas on the lengthened left arm, with right arm untouched.
      assert.ok(
        Math.abs(armReport.boneLengths.leftUpperArm! - nomReport.boneLengths.leftUpperArm! - 0.12) < 1e-6,
      );
      assert.ok(
        Math.abs(armReport.boneLengths.leftLowerArm! - nomReport.boneLengths.leftLowerArm! - 0.08) < 1e-6,
      );
      assert.ok(
        Math.abs(armReport.boneLengths.rightUpperArm! - nomReport.boneLengths.rightUpperArm!) < 1e-6,
      );
      assert.ok(
        Math.abs(armReport.boneLengths.rightLowerArm! - nomReport.boneLengths.rightLowerArm!) < 1e-6,
      );

      // Downstream leftHand world pivot shifts by exactly +0.20 m along the canonical +X left arm axis.
      const nomHand = nomJoints.find((j) => j.bone === "leftHand")!.position;
      const armHand = armJoints.find((j) => j.bone === "leftHand")!.position;
      assert.ok(Math.abs(armHand.x - nomHand.x - 0.2) < 1e-5);
      assert.ok(Math.abs(armHand.y - nomHand.y) < 1e-5);
      assert.ok(Math.abs(armHand.z - nomHand.z) < 1e-5);

      // Both upper legs lengthen by +0.10 m and move the ankles down by 0.10 m.
      assert.ok(
        Math.abs(legReport.boneLengths.leftUpperLeg! - nomReport.boneLengths.leftUpperLeg! - 0.1) < 1e-6,
      );
      assert.ok(
        Math.abs(legReport.boneLengths.rightUpperLeg! - nomReport.boneLengths.rightUpperLeg! - 0.1) < 1e-6,
      );
      const nomFoot = nomJoints.find((j) => j.bone === "leftFoot")!.position;
      const legFoot = legJoints.find((j) => j.bone === "leftFoot")!.position;
      assert.ok(Math.abs(nomFoot.y - legFoot.y - 0.1) < 1e-5);

      // Verify articulated motion preserves bone lengths and pivot alignment on edited subjects.
      for (const [label, mounted] of [
        ["bones-long-arm", longArmMounted],
        ["bones-long-legs", longLegMounted],
      ] as const) {
        for (const [index, entry] of HUMAN_POLYGON_POSES.entries()) {
          if (index === 0) continue;
          const pose: IAutoMoviePose = {
            skeleton: mounted.compiled.humanoid.skeleton.id,
            root: entry.pose.root,
            joints: entry.pose.joints,
          };
          const resolved = mounted.compiled.resolveRig(pose);
          mounted.drawing.setPose({
            posed: mounted.compiled.displayPlacements(resolved),
          });
          mounted.root.updateMatrixWorld(true);
          const report = validatePolygonSkeletonAlignment(
            label,
            entry.name,
            mounted.compiled,
            mounted.compiled.resolveSharedJoints(resolved),
            mounted.drawing,
            pose,
          );
          assert.deepEqual(report.failures, [], `${label}@${entry.name}`);
          assert.ok(report.maxPivotErrorMetres <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M);
          assert.ok(report.maxBoneLengthDriftMetres <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M);
          assert.ok(report.maxModuleVertexErrorMetres <= HUMAN_POLYGON_ALIGNMENT_TOLERANCE_M);
        }
      }
    } finally {
      paramMounted.dispose();
      nominalMounted.dispose();
      longArmMounted.dispose();
      longLegMounted.dispose();
    }
  });

  test("polygonSubjects exposes matched whole-body and joint views, mark kinds and motion updates", async (): Promise<void> => {
    const offered = polygonSubjects();
    for (const name of [
      "polygon-m-average",
      "polygon-f-average",
      "polygon-m-average-long-arm-params",
      "polygon-synthetic-bones-nominal",
      "polygon-synthetic-bones-long-left-arm",
      "polygon-synthetic-bones-long-legs",
    ]) {
      assert.ok(Object.hasOwn(offered, name), `Missing subject ${name}`);
    }

    const scene = await offered["polygon-synthetic-bones-long-left-arm"]!.create();
    try {
      assert.deepEqual(scene.markKinds, HUMAN_POLYGON_MARK_KINDS);
      assert.equal(scene.durationSeconds, HUMAN_POLYGON_POSES.length);
      for (const viewName of [
        "body/front",
        "body/side",
        "body/left",
        "body/back",
        "body/three-quarter",
        "comparison/left-arm",
        "joint/left-shoulder",
        "joint/left-elbow",
        "joint/left-wrist",
        "joint/hips-pelvis",
        "joint/left-knee",
        "joint/left-ankle",
        "joint/neck-head",
      ]) {
        assert.ok(scene.views && Object.hasOwn(scene.views, viewName), `Missing view ${viewName}`);
      }

      await scene.seek(0);
      const restWrist = scene.views!["joint/left-wrist"]!(0).target;
      const restBoneMark = scene.marks!(0).find((m) => m.kind === "bone")!;
      assert.equal(restBoneMark.shape.type, "segments");
      const restSnapshot: number[] = [...restBoneMark.shape.points];

      await scene.seek(1);
      const bentWrist = scene.views!["joint/left-wrist"]!(1).target;
      const bentBoneMark = scene.marks!(1).find((m) => m.kind === "bone")!;
      assert.equal(bentBoneMark.shape.type, "segments");

      // Elbow flexion + shoulder abduction must move the wrist target and skeleton bone overlay.
      const wristTravel: number = Math.hypot(
        bentWrist.x - restWrist.x,
        bentWrist.y - restWrist.y,
        bentWrist.z - restWrist.z,
      );
      assert.ok(wristTravel > 0.15, `Expected wrist travel > 0.15 m, got ${wristTravel} m`);
      assert.notDeepEqual(bentBoneMark.shape.points, restSnapshot);
    } finally {
      scene.dispose();
    }
  });

  test("neutral upright polygon geometry has no non-adjacent hips/chest overlap on m-average and f-average", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const failures: string[] = [];
    for (const [id, parameters] of [
      ["m-average", M_AVERAGE_PARAMETERS],
      ["f-average", F_AVERAGE_PARAMETERS],
    ] as const) {
      const mounted = buildMountedDrawing(
        { type: "human", id, location: TEST_LOCATION, parameters },
        `Synthetic ${id}`,
      );
      try {
        const hipsMod = mounted.compiled.rings.modules.find((m) => m.bone === "hips")!;
        const chestMod = mounted.compiled.rings.modules.find((m) => m.bone === "chest")!;
        const hipsMaxY: number = Math.max(
          ...hipsMod.rings.flatMap((r) => r.points.map((p) => p.y)),
        );
        const chestMinY: number = Math.min(
          ...chestMod.rings.flatMap((r) => r.points.map((p) => p.y)),
          chestMod.basePole?.y ?? Infinity,
        );
        const scene: THREE.Scene = new THREE.Scene();
        scene.add(mounted.root);
        mounted.root.updateMatrixWorld(true);
        const observed = AutoMovieRenderInspection.observePlacedSceneCollisions({
          time: { filmTime: 0 },
          layers: [{ id: "main", root: scene, localSeconds: 0 }],
          geometry,
          limits: {
            comparisons: 1_000_000,
            posedVertices: 10_000_000,
            surfaceTriangles: 100_000_000,
            sweptCells: 1_000,
          },
        });
        const hipsChest = observed.findings.find(
          (f) =>
            f.paths?.some((p) => p.includes("human.polygon.hips")) &&
            f.paths?.some((p) => p.includes("human.polygon.chest")),
        );
        const sep = hipsChest?.witness.measurements?.find((m) => m.name === "separation")?.value;
        console.info(
          "human.polygon.neutral-clearance " +
            JSON.stringify({
              id,
              hipsTopRingY: hipsMod.rings.at(-1)!.centre.y,
              hipsLumbarRingY: hipsMod.rings.at(-2)!.centre.y,
              hipsMaxY,
              chestRingY: chestMod.rings[0]!.centre.y,
              chestRingDepth: chestMod.rings[0]!.depth,
              chestBasePoleY: chestMod.basePole?.y,
              chestMinY,
              verticalOverlapMm: Number(((hipsMaxY - chestMinY) * 1000).toFixed(4)),
              collisionSeparationMm:
                typeof sep === "number" ? Number((sep * 1000).toFixed(4)) : null,
            }),
        );
        if (hipsChest !== undefined) {
          failures.push(
            `${id} neutral upright hips/chest overlap: vertical=${((hipsMaxY - chestMinY) * 1000).toFixed(3)} mm, collision=${sep}`,
          );
        }
      } finally {
        mounted.dispose();
      }
    }
    assert.deepEqual(failures, []);
  });

  test("humanSegments physical collider pairs have zero non-adjacent overlap at T-pose and relaxed standing even without the declared exclusions and catch crossed thighs", (): void => {
    for (const [id, parameters, massKg] of [
      ["m-average", M_AVERAGE_PARAMETERS, 78.36467405880832],
      ["f-average", F_AVERAGE_PARAMETERS, 61.95270373127933],
    ] as const) {
      const compiler = new AutoMovieCompiler();
      try {
        const added = compiler.replace([{
          type: "human", id, location: TEST_LOCATION, parameters, massKg,
        }]);
        assert.ok(added.success, added.success ? "" : JSON.stringify(added.errors));
        const ref = { target: "human" as const, id };
        const segResult = compiler.model.product(ref, { type: "humanSegments" });
        assert.ok(segResult.success, segResult.success ? "" : JSON.stringify(segResult.errors));
        const body = segResult.value;

        // Only the two pairs of each side that overlap by anatomy are left out. The palm and the digits stay in.
        assert.deepEqual(body.collisionExclusions?.map(({ a, b }) => `${a}/${b}`), [
          "spine/leftUpperArm", "leftLowerArm/leftThumbMetacarpal", "spine/rightUpperArm", "rightLowerArm/rightThumbMetacarpal",
        ]);
        const linked = (a: string, b: string): boolean =>
          body.joints.some(({ parent, child }) =>
            (parent === a && child === b) || (parent === b && child === a));

        const compiled = compileHumanPolygonInspection(
          { type: "human", id, location: TEST_LOCATION, parameters, massKg },
          id,
        );
        try {
          const measureOverlaps = (pose?: IAutoMoviePose): readonly { pair: string; depthMm: number }[] => {
            const resolved = compiled.resolveRig(pose);
            const frames = new Map<string, { position: (typeof resolved)[number] extends infer R ? R extends { worldPosition: infer P } ? P : never : never; rotation: (typeof resolved)[number] extends infer R ? R extends { worldRotation: infer Q } ? Q : never : never }>(
              resolved
                .filter((slot): slot is NonNullable<typeof slot> => slot !== undefined)
                .map((slot) => [
                  slot.bone,
                  { position: slot.worldPosition, rotation: slot.worldRotation },
                ]),
            );
            const hits: { pair: string; depthMm: number }[] = [];
            for (let i = 0; i < body.segments.length; ++i) {
              const segA = body.segments[i]!;
              const frameA = frames.get(segA.bone)!;
              for (let j = i + 1; j < body.segments.length; ++j) {
                const segB = body.segments[j]!;
                if (linked(segA.bone, segB.bone)) continue;
                const frameB = frames.get(segB.bone)!;
                for (const sa of segA.shapes) {
                  for (const sb of segB.shapes) {
                    const gap = AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(sa, sb)(
                      frameA,
                      frameB,
                    );
                    if (gap < 0) {
                      hits.push({
                        pair: `${sa.id}/${sb.id}`,
                        depthMm: Number((-gap * 1000).toFixed(4)),
                      });
                    }
                  }
                }
              }
            }
            hits.sort((a, b) => b.depthMm - a.depthMm);
            return hits;
          };

          const clearPoses: readonly [string, IAutoMoviePose | undefined][] = [
            ["t-pose", undefined],
            [
              "relaxed-standing",
              {
                skeleton: compiled.humanoid.skeleton.id,
                root: null,
                joints: [
                  { bone: "leftUpperArm", abduction: 15, flexion: 0, twist: 0 },
                  { bone: "rightUpperArm", abduction: 15, flexion: 0, twist: 0 },
                ],
              },
            ],
          ];
          for (const [poseName, pose] of clearPoses) {
            const hits = measureOverlaps(pose);
            console.info(
              "human.polygon.segments-audit " +
                JSON.stringify({ id, pose: poseName, overlapCount: hits.length, hits: hits.slice(0, 10) }),
            );
            assert.deepEqual(
              hits,
              [],
              `${id}@${poseName} non-adjacent overlaps: ${JSON.stringify(hits)}`,
            );
          }

          // Negative control 1: crossed thighs (adducting both hips inward) must collide.
          const crossedThighs = measureOverlaps({
            skeleton: compiled.humanoid.skeleton.id,
            root: null,
            joints: [
              { bone: "leftUpperLeg", abduction: -20, flexion: 10, twist: 0 },
              { bone: "rightUpperLeg", abduction: -20, flexion: -10, twist: 0 },
            ],
          });
          assert.ok(
            crossedThighs.some((h) => h.pair.includes("UpperLeg") && h.depthMm > 10),
            `${id} crossed-thigh negative control must detect UpperLeg collision: ${JSON.stringify(crossedThighs)}`,
          );

          // Negative control 2: pressing arms straight down (0 deg abduction) into thighs must collide.
          const pressed = measureOverlaps({
            skeleton: compiled.humanoid.skeleton.id,
            root: null,
            joints: [
              { bone: "leftUpperArm", abduction: 0, flexion: 0, twist: 0 },
              { bone: "rightUpperArm", abduction: 0, flexion: 0, twist: 0 },
            ],
          });
          assert.ok(
            pressed.some((h) => h.depthMm > 10),
            `${id} expected arm-into-thigh gate to catch 0 deg abduction: ${JSON.stringify(pressed)}`,
          );
        } finally {
          compiled.close();
        }
      } finally {
        compiler.close();
      }
    }
  });
});
