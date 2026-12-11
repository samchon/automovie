import {
  AutoMovieEngineArkitChannels,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieArkitChannel,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import {
  AutoMovieRenderSceneMotion,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelInstance,
} from "@automovie/render";
import * as THREE from "three";

import type { IHumanSelfContact } from "../internal/self-contact/IHumanSelfContact";
import type { IHumanSelfContactMeasurement } from "../internal/self-contact/IHumanSelfContactMeasurement";
import type { IHumanSelfContactVerdict } from "../internal/self-contact/IHumanSelfContactVerdict";
import { judgeHumanSelfContact } from "../internal/self-contact/judgeHumanSelfContact";
import { prepareHumanSelfContact } from "../internal/self-contact/prepareHumanSelfContact";
import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";
import type { IHumanCaptureContactPose } from "./IHumanCaptureContactPose";
import { listHumanCaptureContactPoses } from "./listHumanCaptureContactPoses";

/**
 * Build `<person>@contact-matrix` (#5093): seek across the poses
 * `listHumanCaptureContactPoses` lists, each from its views, one frame per
 * second, and measure each pose's self-contact once, the first time a frame
 * shows it.
 *
 * The skin is measured on a separate pose instance of the same prepared skin,
 * posed and expressed as the drawn model is. Each region pair's crossing
 * triangles are marked as `contact/defect` or `contact/declared`, anchored to
 * the person's group, and `inspectPlaced` reports every region pair of the
 * shown pose with its verdict and measurements under `human.self-contact`,
 * and the cost under `human.self-contact.cost`.
 *
 * @returns The subject's seek, marks and inspection over the given scene.
 */
export function buildHumanCaptureContactMatrix(input: {
  person: string;
  prepared: IAutoMovieHumanPreparedSkin;
  instance: IAutoMovieRenderModelInstance;
  root: THREE.Group;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  raster: number;
  dispose: () => void;
}): IAutoMovieRenderDrawScene {
  const { person, prepared, instance, root, scene, camera } = input;
  const visemes: string[] = (prepared.bodyMesh.targets ?? [])
    .filter(
      (target): boolean =>
        target.name.startsWith("viseme_") && (target.driver ?? null) === null,
    )
    .map((target): string => target.name);
  const poses: IHumanCaptureContactPose[] = listHumanCaptureContactPoses(
    prepared.skeleton,
    visemes,
  );
  const frames: { pose: number; view: IHumanCaptureBodyView }[] =
    poses.flatMap((pose: IHumanCaptureContactPose, index: number) =>
      pose.views.map((name: string) => {
        const view: IHumanCaptureBodyView | undefined =
          HUMAN_CAPTURE_BODY_VIEWS.find(
            (candidate: IHumanCaptureBodyView): boolean =>
              candidate.name === name,
          );
        if (view === undefined)
          throw new Error(`Contact pose ${pose.name} names no view "${name}"`);
        return { pose: index, view };
      }),
    );
  const names: string[] = [
    ...new Set(
      poses.flatMap((pose: IHumanCaptureContactPose): string[] =>
        Object.keys(pose.expression),
      ),
    ),
  ];
  const isChannel = (name: string): boolean =>
    AutoMovieEngineArkitChannels.has(name as AutoMovieArkitChannel);
  const express = AutoMovieEngineKinematics.prepareResolveExpressionJoints(
    prepared.skeleton,
    prepared.model.expressionJoints ?? [],
  );

  const preparing: number = performance.now();
  const contact: IHumanSelfContact = prepareHumanSelfContact(prepared);
  const preparation: number = performance.now() - preparing;
  const probe: IAutoMovieHumanSkinInstance = prepared.instantiate();
  const measured: Map<number, IMeasured> = new Map();
  let shown: number = 0;

  const measure = (index: number): IMeasured => {
    const known: IMeasured | undefined = measured.get(index);
    if (known !== undefined) return known;
    const pose: IHumanCaptureContactPose = poses[index]!;
    const posed = probe.applyPose({
      skeleton: prepared.skeleton.id,
      root: null,
      joints: pose.joints.map((joint) => ({ ...joint })),
    });
    if (!posed.success)
      throw new Error(`Contact pose ${pose.name}: ${posed.reason}`);
    const expressed = probe.patch({
      expressionWeights: Object.fromEntries(
        names.map((name: string): [string, number] => [
          name,
          pose.expression[name] ?? 0,
        ]),
      ),
    });
    if (!expressed.success)
      throw new Error(`Contact pose ${pose.name}: ${expressed.reason}`);
    const positions: Float64Array = contact.place(probe);
    const measurement: IHumanSelfContactMeasurement = contact.measure(positions);
    const result: IMeasured = {
      positions,
      measurement,
      verdicts: judgeHumanSelfContact(measurement.pairs, pose.declarations),
    };
    measured.set(index, result);
    return result;
  };

  const focus: THREE.Vector3 = new THREE.Vector3();
  return {
    scene,
    camera,
    durationSeconds: frames.length,
    fps: 1,
    width: input.raster,
    height: input.raster,
    markKinds: [DEFECT, DECLARED],
    marks: (): readonly IAutoMovieMark[] => {
      const { positions, verdicts } = measure(shown);
      return verdicts.flatMap(
        (verdict: IHumanSelfContactVerdict): IAutoMovieMark[] => {
          if (verdict.pair === null || verdict.pair.crossings === 0) return [];
          const defect: boolean = verdict.verdict === "defect";
          const points: number[] = [];
          for (const t of verdict.pair.triangles)
            for (let corner: number = 0; corner < 3; ++corner) {
              const from: number = 3 * contact.indices[3 * t + corner]!;
              const to: number =
                3 * contact.indices[3 * t + ((corner + 1) % 3)]!;
              points.push(
                positions[from]!,
                positions[from + 1]!,
                positions[from + 2]!,
                positions[to]!,
                positions[to + 1]!,
                positions[to + 2]!,
              );
            }
          return [
            {
              path: `${person}/contact/${verdict.regions[0]}/${verdict.regions[1]}`,
              kind: defect ? DEFECT : DECLARED,
              label: defect ? "self-contact defect" : "declared self-contact",
              color: defect ? 0xe5484d : 0xf5a524,
              shape: { type: "segments", points },
              flagged: defect,
              anchor: person,
            },
          ];
        },
      );
    },
    inspectPlaced: (
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): IAutoMovieInspectionDiagnostics => {
      const pose: IHumanCaptureContactPose = poses[shown]!;
      const { measurement, verdicts } = measure(shown);
      const findings: IAutoMovieInspectionDiagnostics.IFinding[] = verdicts.map(
        (
          verdict: IHumanSelfContactVerdict,
        ): IAutoMovieInspectionDiagnostics.IFinding => ({
          check: CHECK,
          key: `${pose.name}:${verdict.regions[0]}|${verdict.regions[1]}`,
          code: verdict.verdict,
          paths: [],
          category: verdict.verdict === "defect" ? "error" : "warning",
          confidence: "confirmed",
          message: `${pose.name}: ${verdict.regions[0]} and ${verdict.regions[1]} ${verdict.verdict}${verdict.declared === null ? "" : ` (declared ${verdict.declared})`}`,
          witness: {
            ...(verdict.pair === null ? {} : { rank: verdict.pair.depth }),
            measurements:
              verdict.pair === null
                ? []
                : [
                    { name: "crossings", value: verdict.pair.crossings, unit: "pairs" },
                    { name: "crossing area", value: verdict.pair.crossingArea, unit: "m2" },
                    {
                      name: "depth",
                      value: verdict.pair.depth,
                      ...(verdict.declared === "press"
                        ? { limit: AutoMovieEngineFilmTolerance.SELF }
                        : {}),
                      unit: "m",
                    },
                    { name: "contact area", value: verdict.pair.contactArea, unit: "m2" },
                  ],
          },
        }),
      );
      findings.push({
        check: COST,
        key: pose.name,
        code: "cost",
        paths: [],
        category: "warning",
        confidence: "confirmed",
        message: `${pose.name}: self-contact preparation and measurement time`,
        witness: {
          measurements: [
            { name: "preparation", value: preparation, unit: "ms" },
            { name: "measurement", value: measurement.milliseconds, unit: "ms" },
          ],
        },
      });
      return {
        scope: `${person}@contact-matrix`,
        time: sample.time,
        findings,
        coverage: [{ check: CHECK, key: pose.name, required: false, success: true }],
      };
    },
    seek: async (seconds: number): Promise<void> => {
      const frame = frames[
        Math.max(0, Math.min(frames.length - 1, Math.floor(seconds)))
      ]!;
      shown = frame.pose;
      const pose: IHumanCaptureContactPose = poses[frame.pose]!;
      const channels: [string, number][] = Object.entries(pose.expression).filter(
        ([name]): boolean => isChannel(name),
      );
      // The drawn model is placed as the render player resolves a sample: the
      // joints the channels move, then the targets of their names.
      const placed: IAutoMovieMotionSample = express({
        pose: {
          skeleton: prepared.skeleton.id,
          root: null,
          joints: pose.joints.map((joint) => ({ ...joint })),
        },
        expression:
          channels.length === 0
            ? null
            : {
                preset: "neutral",
                intensity: 1,
                blendshapes: channels.map(([channel, weight]) => ({
                  channel: channel as AutoMovieArkitChannel,
                  weight,
                })),
              },
      });
      instance.applyPose(placed.pose);
      AutoMovieRenderSceneMotion.applyExpression(instance.model, placed.expression);
      instance.model.object.traverse((object: THREE.Object3D): void => {
        if (!(object instanceof THREE.Mesh)) return;
        const dictionary = object.morphTargetDictionary;
        const influences = object.morphTargetInfluences;
        if (dictionary === undefined || influences === undefined) return;
        for (const name of names) {
          const at: number | undefined = dictionary[name];
          if (at !== undefined && !isChannel(name))
            influences[at] = pose.expression[name] ?? 0;
        }
      });
      root.updateMatrixWorld(true);
      instance.model.bones.get(pose.focus)?.getWorldPosition(focus);
      const [dx, dy, dz] = frame.view.direction;
      camera.up.set(...frame.view.up);
      camera.position.set(
        focus.x + dx * pose.distance,
        focus.y + dy * pose.distance,
        focus.z + dz * pose.distance,
      );
      camera.lookAt(focus);
      camera.updateMatrixWorld(true);
    },
    dispose: (): void => {
      probe.dispose();
      input.dispose();
    },
  };
}

/** One pose's measured self-contact and how it stands. */
interface IMeasured {
  /** The posed body skin and parts. */
  positions: Float64Array;

  /** The measurement. */
  measurement: IHumanSelfContactMeasurement;

  /** Each region pair's verdict. */
  verdicts: IHumanSelfContactVerdict[];
}

const CHECK: string = "human.self-contact";
const COST: string = "human.self-contact.cost";
const DEFECT: string = "contact/defect";
const DECLARED: string = "contact/declared";
