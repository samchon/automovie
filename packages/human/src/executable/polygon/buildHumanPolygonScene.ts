import type {
  AutoMovieHumanJointName,
  IAutoMovieCaptureInstant,
  IAutoMovieHumanInput,
  IAutoMovieMark,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieRenderHumanPolygon,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawView,
} from "@automovie/render";
import * as THREE from "three";

import { AutoMovieHumanCanonicalBody } from "../../skeleton/body/AutoMovieHumanCanonicalBody";
import { HUMAN_CAPTURE_RASTER as RASTER } from "../capture/HUMAN_CAPTURE_RASTER";
import { HUMAN_POLYGON_POSES } from "./HUMAN_POLYGON_POSES";
import type {
  IHumanPolygonAlignmentReport,
  IHumanPolygonCompiled,
  IHumanPolygonPoseCase,
  IHumanPolygonResolvedJoint,
} from "./IHumanPolygonInspection";
import { compileHumanPolygonInspection } from "./compileHumanPolygonInspection";
import {
  HUMAN_POLYGON_MARK_KINDS,
  markHumanPolygonSkeleton,
} from "./markHumanPolygonSkeleton";
import { validatePolygonSkeletonAlignment } from "./validatePolygonSkeletonAlignment";

/** Fixed whole-body framing constants (canonical metres, +X left, +Y up, +Z forward). */
const BODY_TARGET: Readonly<IAutoMovieVector3> = { x: 0, y: 0.92, z: 0 };
const BODY_DISTANCE: number = 3.65;
const LEFT_ARM_TARGET: Readonly<IAutoMovieVector3> = { x: 0.54, y: 1.44, z: 0 };

/**
 * Build one interactive/capture draw scene comparing the actual production
 * polygon figure with its own shared skeleton across rest and articulated poses.
 *
 * Whole-body views (`body/front`, `body/side`, `body/left`, `body/back`,
 * `body/three-quarter`) and `comparison/left-arm` use matched fixed canonical
 * world coordinates so baseline vs changed-bone-length captures share identical
 * framing. Joint close-up views (`joint/*`) track the resolved shared-skeleton
 * joint world position at the current pose instant.
 */
export function buildHumanPolygonScene(
  subject: string,
  declaration: IAutoMovieHumanInput,
  label: string,
  poses: readonly IHumanPolygonPoseCase[] = HUMAN_POLYGON_POSES,
): IAutoMovieRenderDrawScene {
  const compiled: IHumanPolygonCompiled = compileHumanPolygonInspection(
    declaration,
    label,
  );
  let drawing: AutoMovieRenderHumanPolygon.IDrawing | undefined;
  try {
    const restRig = compiled.resolveRig();
    const restPosed = compiled.displayPlacements(restRig);
    drawing = AutoMovieRenderHumanPolygon.build({
      bones: [...compiled.bind],
      posed: restPosed,
    });

    // Mount the polygon drawing under the exact same canonical reflection as
    // production (`gallery/src/executable/subjects.ts` and `ScenePlayer.ts`).
    const root: THREE.Group = new THREE.Group();
    root.name = subject;
    root.matrixAutoUpdate = false;
    root.matrix.fromArray([...AutoMovieHumanCanonicalBody.REFLECTION]);
    root.add(drawing.object);

    const scene: THREE.Scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef1f5);
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 1.65);
    key.position.set(1.8, 3.0, 2.8);
    const fill: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 1.05);
    fill.position.set(-2.2, 2.0, -2.4);
    const rim: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 0.65);
    rim.position.set(0.0, 2.8, -2.5);
    scene.add(key, key.target, fill, fill.target, rim, rim.target, root);

    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      35,
      1,
      0.02,
      25,
    );
    camera.position.set(BODY_TARGET.x, BODY_TARGET.y, BODY_TARGET.z + BODY_DISTANCE);
    camera.lookAt(BODY_TARGET.x, BODY_TARGET.y, BODY_TARGET.z);
    camera.updateMatrixWorld(true);

    let currentIndex: number = -1;
    let currentJoints: readonly IHumanPolygonResolvedJoint[] = [];
    let currentMarks: IAutoMovieMark[] = [];
    const reportedPoses: Set<number> = new Set();

    function applyPoseIndex(index: number): void {
      const clamped: number = Math.max(0, Math.min(poses.length - 1, index));
      if (clamped === currentIndex) return;
      const entry: IHumanPolygonPoseCase = poses[clamped]!;
      const pose: IAutoMoviePose = {
        skeleton: compiled.humanoid.skeleton.id,
        root: entry.pose.root,
        joints: entry.pose.joints,
      };
      const resolved = compiled.resolveRig(pose);
      const placements = compiled.displayPlacements(resolved);
      drawing!.setPose({ posed: placements });
      root.updateMatrixWorld(true);

      currentJoints = compiled.resolveSharedJoints(resolved);
      currentMarks = markHumanPolygonSkeleton(subject, compiled, currentJoints, drawing!);
      currentIndex = clamped;

      if (!reportedPoses.has(clamped)) {
        reportedPoses.add(clamped);
        const report: IHumanPolygonAlignmentReport = validatePolygonSkeletonAlignment(
          subject,
          entry.name,
          compiled,
          currentJoints,
          drawing!,
          clamped === 0 ? undefined : pose,
        );
        console.info(
          "human.polygon.alignment " +
            JSON.stringify({
              subject: report.subject,
              label: compiled.label,
              pose: report.poseName,
              sharedBones: report.sharedBoneCount,
              carriers: report.humanoidCarrierCount,
              parts: report.emittedPartCount,
              vertices: report.totalVertices,
              triangles: report.totalTriangles,
              octagonal: report.allRingsOctagonal,
              flatClay: report.flatShadedClay,
              maxPivotErrorMm: Number((report.maxPivotErrorMetres * 1000).toFixed(4)),
              maxBoneLengthDriftMm: Number((report.maxBoneLengthDriftMetres * 1000).toFixed(4)),
              maxModuleVertexErrorMm: Number((report.maxModuleVertexErrorMetres * 1000).toFixed(4)),
              leftUpperArmMm: report.boneLengths.leftUpperArm !== undefined
                ? Number((report.boneLengths.leftUpperArm * 1000).toFixed(2))
                : null,
              leftLowerArmMm: report.boneLengths.leftLowerArm !== undefined
                ? Number((report.boneLengths.leftLowerArm * 1000).toFixed(2))
                : null,
              leftUpperLegMm: report.boneLengths.leftUpperLeg !== undefined
                ? Number((report.boneLengths.leftUpperLeg * 1000).toFixed(2))
                : null,
              failures: report.failures,
            }),
        );
      }
    }

    // Place the opening pose immediately so views and bounds are valid before seek.
    applyPoseIndex(0);

    function jointPoint(name: AutoMovieHumanJointName): IAutoMovieVector3 {
      const found: IHumanPolygonResolvedJoint | undefined = currentJoints.find(
        (j) => j.bone === name,
      );
      return found ? found.position : BODY_TARGET;
    }

    function closeup(
      joint: AutoMovieHumanJointName,
      offset: readonly [number, number, number],
      targetShift: readonly [number, number, number] = [0, 0, 0],
    ): () => IAutoMovieRenderDrawView {
      return (): IAutoMovieRenderDrawView => {
        const base: IAutoMovieVector3 = jointPoint(joint);
        const target: IAutoMovieVector3 = {
          x: base.x + targetShift[0],
          y: base.y + targetShift[1],
          z: base.z + targetShift[2],
        };
        return {
          position: {
            x: target.x + offset[0],
            y: target.y + offset[1],
            z: target.z + offset[2],
          },
          target,
        };
      };
    }

    const views: Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>> = {
      "body/front": (): IAutoMovieRenderDrawView => ({
        position: { x: BODY_TARGET.x, y: BODY_TARGET.y, z: BODY_TARGET.z + BODY_DISTANCE },
        target: BODY_TARGET,
      }),
      "body/side": (): IAutoMovieRenderDrawView => ({
        position: { x: BODY_TARGET.x - BODY_DISTANCE, y: BODY_TARGET.y, z: BODY_TARGET.z },
        target: BODY_TARGET,
      }),
      "body/left": (): IAutoMovieRenderDrawView => ({
        position: { x: BODY_TARGET.x + BODY_DISTANCE, y: BODY_TARGET.y, z: BODY_TARGET.z },
        target: BODY_TARGET,
      }),
      "body/back": (): IAutoMovieRenderDrawView => ({
        position: { x: BODY_TARGET.x, y: BODY_TARGET.y, z: BODY_TARGET.z - BODY_DISTANCE },
        target: BODY_TARGET,
      }),
      "body/three-quarter": (): IAutoMovieRenderDrawView => ({
        position: {
          x: BODY_TARGET.x + BODY_DISTANCE * 0.55,
          y: BODY_TARGET.y + 0.15,
          z: BODY_TARGET.z + BODY_DISTANCE * 0.82,
        },
        target: BODY_TARGET,
      }),
      "comparison/left-arm": (): IAutoMovieRenderDrawView => ({
        position: { x: LEFT_ARM_TARGET.x, y: LEFT_ARM_TARGET.y, z: 2.1 },
        target: LEFT_ARM_TARGET,
      }),
      "joint/left-shoulder": closeup("leftUpperArm", [0.34, 0.08, 0.78]),
      "joint/left-elbow": closeup("leftLowerArm", [0.14, 0.06, 0.78]),
      "joint/left-wrist": closeup("leftHand", [0.12, 0.14, 0.58], [0.05, 0, 0]),
      "joint/hips-pelvis": closeup("hips", [-0.15, 0.05, 0.96]),
      "joint/left-knee": closeup("leftLowerLeg", [0.68, 0.04, 0.28]),
      "joint/left-ankle": closeup("leftFoot", [0.68, 0.09, 0.34], [0, -0.02, 0.06]),
      "joint/neck-head": closeup("head", [0.14, 0.02, 0.72]),
    };

    const instants: readonly IAutoMovieCaptureInstant[] = poses.map(
      (entry: IHumanPolygonPoseCase, seconds: number): IAutoMovieCaptureInstant => ({
        seconds,
        label: `${entry.name} (${label})`,
      }),
    );

    return {
      scene,
      camera,
      durationSeconds: poses.length,
      fps: 1,
      width: RASTER,
      height: RASTER,
      views,
      instants,
      markKinds: HUMAN_POLYGON_MARK_KINDS,
      marks: (): readonly IAutoMovieMark[] => currentMarks,
      place: (seconds: number): void => {
        applyPoseIndex(Math.round(seconds));
      },
      seek: async (seconds: number): Promise<void> => {
        applyPoseIndex(Math.round(seconds));
      },
      dispose: (): void => {
        drawing?.dispose();
        compiled.close();
      },
    };
  } catch (error) {
    drawing?.dispose();
    compiled.close();
    throw error;
  }
}
