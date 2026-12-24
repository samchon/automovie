import {
  AutoMovieGeometryArkitChannels,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
} from "@automovie/geometry";
import type {
  AutoMovieArkitChannel,
  AutoMovieViseme,
  IAutoMovieBlendshapeChannel,
  IAutoMovieCaptureInstant,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieJointPose,
  IAutoMovieMark,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import {
  AutoMovieRenderSceneMotion,
  AutoMovieRenderSkinReadback,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderSkinReadback,
} from "@automovie/render";
import * as THREE from "three";

import type { HumanContactPieceVisitor } from "../../internal/self-contact/HumanContactPieceVisitor";
import type { IHumanContactInspection } from "../../internal/self-contact/IHumanContactInspection";
import type { IHumanSelfContact } from "../../internal/self-contact/IHumanSelfContact";
import type { IHumanSelfContactDepth } from "../../internal/self-contact/IHumanSelfContactDepth";
import type { IHumanSelfContactPocket } from "../../internal/self-contact/IHumanSelfContactPocket";
import type { IHumanSelfContactVerdict } from "../../internal/self-contact/IHumanSelfContactVerdict";
import { judgeHumanSelfContact } from "../../internal/self-contact/judgeHumanSelfContact";
import { prepareHumanContactParity } from "../../internal/self-contact/prepareHumanContactParity";
import { prepareHumanSelfContact } from "../../internal/self-contact/prepareHumanSelfContact";
import { readHumanContactWitness } from "../../internal/self-contact/readHumanContactWitness";
import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureActionScene } from "./IHumanCaptureActionScene";
import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";
import type { IHumanCaptureContactPose } from "./IHumanCaptureContactPose";
import type { IHumanCaptureFraming } from "./IHumanCaptureFraming";
import type { IHumanCaptureSamples } from "./IHumanCaptureSamples";
import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";
import { listHumanCaptureContactPoses } from "./listHumanCaptureContactPoses";
import { prepareHumanCaptureCamera } from "./prepareHumanCaptureCamera";
import { prepareHumanCaptureRegion } from "./prepareHumanCaptureRegion";
import { prepareHumanCaptureSamples } from "./prepareHumanCaptureSamples";
import { HUMAN_CAPTURE_VISEMES } from "./viseme/HUMAN_CAPTURE_VISEMES";

/**
 * Build `<person>@contact-matrix` (#5093): seek across the poses
 * `listHumanCaptureContactPoses` lists, each from its views, one frame per
 * second. Neutral uses the subject's full-figure bounds. Close views follow
 * their posed joint. The remaining whole-figure cameras follow the original
 * selection. Adjacent views of a pose share one measured surface.
 *
 * The skin is measured on a separate pose instance of the same prepared skin,
 * posed and expressed as the drawn model is. Each region pair's crossing
 * triangles are marked as `contact/defect` or `contact/declared`, anchored to
 * the person's group, and `inspectPlaced` reports every region pair of the
 * shown pose with its verdict and measurements under `human.self-contact`.
 * For distinct regions the first and second depths follow the finding key's
 * order. A positive depth includes its vertex in the combined skin buffer.
 * The subject records the cost of each new placement under
 * `human.self-contact.cost` and, unless `readback` is explicitly set to
 * `false`, the skin’s GPU error under `human.self-contact.gpu` during capture,
 * both before and after contact correction.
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
  centre: THREE.Vector3;
  neutralDistance: number;
  raster: number;
  /** Gives the pose in which one place of this person lies on another. */
  touch: (touch: IHumanCaptureTouch) => IAutoMovieJointPose[];
  /**
   * Run GPU-vs-CPU skin parity readback when `inspectPlaced` receives an
   * `auditRaster`. Defaults to `true` so capture parity gates stay active;
   * pass `false` to skip WebGL readback during CPU-only self-contact surveys.
   */
  readback?: boolean;
  dispose: () => void;
}): IHumanCaptureActionScene {
  const { person, prepared, instance, root, scene, camera } = input;
  const verifyReadback: boolean = input.readback !== false;
  const targets: Set<string> = new Set(
    (prepared.bodyMesh.targets ?? [])
      .filter(
        (target: IAutoMovieMeshMorphTarget): boolean =>
          target.name.startsWith("viseme_") && (target.driver ?? null) === null,
      )
      .map((target: IAutoMovieMeshMorphTarget): string => target.name),
  );
  const visemes: string[] = HUMAN_CAPTURE_VISEMES.map(
    (viseme: AutoMovieViseme): string => `viseme_${viseme}`,
  ).filter((name: string): boolean => name === "viseme_sil" || targets.has(name));
  const poses: IHumanCaptureContactPose[] = listHumanCaptureContactPoses(
    prepared,
    visemes,
    input.touch,
  );
  const actions: IHumanCaptureAction[] = poses.map(
    (pose: IHumanCaptureContactPose): IHumanCaptureAction => {
      const channels: IAutoMovieBlendshapeChannel[] = [];
      let visemes: IAutoMovieHumanVisemeWeights | undefined;
      for (const [name, weight] of Object.entries(pose.expression))
        if (AutoMovieGeometryArkitChannels.has(name as AutoMovieArkitChannel))
          channels.push({ channel: name as AutoMovieArkitChannel, weight });
        else if (name.startsWith("viseme_"))
          (visemes ??= {})[name.slice("viseme_".length) as AutoMovieViseme] = weight;
      return {
        name: pose.name,
        sample: {
          pose: { skeleton: prepared.skeleton.id, root: null, joints: [...pose.joints] },
          expression: channels.length === 0
            ? null
            : { preset: "neutral", intensity: 1, blendshapes: channels },
        },
        visemes,
      };
    },
  );
  const { samples, weights }: IHumanCaptureSamples =
    prepareHumanCaptureSamples(prepared, actions);
  interface IFrame {
    action: IHumanCaptureAction;
    pose: number;
    view: IHumanCaptureBodyView;
    whole: boolean;
  }
  const frames: IFrame[] = poses.flatMap(
    (pose: IHumanCaptureContactPose, index: number): IFrame[] =>
      pose.views.map((name: string): IFrame => {
        const view: IHumanCaptureBodyView | undefined =
          HUMAN_CAPTURE_BODY_VIEWS.find(
            (candidate: IHumanCaptureBodyView): boolean =>
              candidate.name === name,
          );
        if (view === undefined)
          throw new Error(`Contact pose ${pose.name} names no view "${name}"`);
        return { pose: index, action: actions[index]!, view, whole: false };
      }),
  );
  for (const [index, pose] of poses.entries())
    for (const view of HUMAN_CAPTURE_BODY_VIEWS)
      if (pose.closeup !== null || !pose.views.includes(view.name))
        frames.push({ pose: index, action: actions[index]!, view, whole: true });
  const preparing: number = performance.now();
  const contact: IHumanSelfContact = prepareHumanSelfContact(prepared);
  const preparation: number = performance.now() - preparing;
  const probe: IAutoMovieHumanSkinInstance = prepared.instantiate();
  let readback: IAutoMovieRenderSkinReadback | undefined;
  let compare: ReturnType<typeof prepareHumanContactParity> | undefined;
  const bake: number =
    prepared.stages.find(
      (stage: IAutoMovieHumanSkinPreparationStage): boolean =>
        stage.stage === "contact",
    )?.milliseconds ?? 0;
  let measured: IMeasured | undefined;
  let drawing: number = 0;
  let projection: number = 0;
  let regions: number = 0;
  let moved: number = 0;
  let shown: number = 0;
  let placed: number = -1;
  let placementTime: number = 0;

  function measure(index: number): IMeasured {
    if (measured !== undefined) return measured;
    const start: number = performance.now();
    const pose: IHumanCaptureContactPose = poses[index]!;
    // The probe resolves the original channels itself. Replace both
    // halves together so a previous expression cannot enter this pose.
    const update: IAutoMovieHumanSkinInstanceUpdateResult = probe.restore({
      revision: probe.poseRevision,
      pose: actions[index]!.sample.pose,
      expressionWeights: pose.expression,
    });
    if (!update.success)
      throw new Error(`Contact pose ${pose.name}: ${update.errors.map((e) => e.reason).join("; ")}`);
    const restored: number = performance.now() - start;
    const inspection: ReturnType<IHumanSelfContact["inspect"]> = contact.inspect(
      probe,
    );
    if (inspection.kind === "unknown")
      throw new Error("The contact pose belongs to a different preparation.");
    measured = {
      ...inspection,
      placement: restored + inspection.placement,
      verdicts: judgeHumanSelfContact(inspection.measurement.pairs, pose.declarations)
        .map((
          verdict: IHumanSelfContactVerdict,
        ): IMeasured["verdicts"][number] => ({
          ...verdict,
          ...readHumanContactWitness(inspection, verdict.pair),
        })),
    };
    return measured;
  }

  function compareSkin(renderer: THREE.WebGLRenderer): void {
    const current: IMeasured = measure(shown);
    if (current.parity !== undefined) return;
    const reader: IAutoMovieRenderSkinReadback =
      readback ??= AutoMovieRenderSkinReadback.prepare(instance.model);
    compare ??= prepareHumanContactParity(prepared);
    current.parity = compare(
      poses[shown]!.name,
      (part: string): ArrayLike<number> =>
        part === "body" ? current.positions : probe.partPositions(part),
      (visit: HumanContactPieceVisitor): void => {
        reader.read(
          renderer,
          (
            part: string,
            mesh: THREE.SkinnedMesh,
            positions: Float32Array,
          ): void => {
            visit(part, mesh.geometry.userData.automovieSourceVertices, positions);
          },
        );
      },
    );
  }

  function pocketMeasurements(
    pockets: IHumanSelfContactDepth["pockets"],
  ): IAutoMovieInspectionDiagnostics.IMeasurement[] {
    const readings: IAutoMovieInspectionDiagnostics.IMeasurement[] = [];
    if (pockets === null) return readings;
    for (const side of [0, 1] as const) {
      const pocket: IHumanSelfContactPocket | null = pockets[side];
      const prefix: string = side === 0 ? "first" : "second";
      readings.push({
        name: prefix + " region depth",
        value: pocket?.depth ?? 0,
        unit: "m",
      });
      if (pocket !== null)
        readings.push({
          name: prefix + " region vertex",
          value: pocket.vertex,
          unit: "index",
        });
    }
    return readings;
  }

  const frameRegion: ReturnType<typeof prepareHumanCaptureRegion> = prepareHumanCaptureRegion();
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(
    camera,
  );
  return {
    frames,
    samples,
    scene,
    camera,
    durationSeconds: frames.length,
    instants: frames.map(
      (frame: IFrame, seconds: number): IAutoMovieCaptureInstant => ({
        seconds,
        label: `${poses[frame.pose]!.name} | ${frame.whole ? "body | " : ""}${frame.view.name}`,
      }),
    ),
    fps: 1,
    width: input.raster,
    height: input.raster,
    markKinds: [DEFECT, DECLARED],
    marks: (): readonly IAutoMovieMark[] => {
      const { positions, verdicts } = measure(shown);
      return verdicts.flatMap(
        (verdict: IHumanSelfContactVerdict): IAutoMovieMark[] => {
          if (verdict.pair === null || verdict.pair.crossings === 0) return [];
          const defect: boolean = verdict.verdict !== "declared";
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
              label: verdict.verdict === "unmeasured" ? "self-contact of unknown depth" : defect ? "self-contact defect" : "declared self-contact",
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
      if (verifyReadback && sample.auditRaster !== undefined)
        compareSkin(sample.auditRaster.renderer);
      const { measurement, verdicts, placement, parity, model } = measure(shown);
      const stats: IAutoMovieHumanSkinInstance["stats"] = probe.stats;
      const findings: IAutoMovieInspectionDiagnostics.IFinding[] = verdicts.map(
        (
          verdict: IMeasured["verdicts"][number],
        ): IAutoMovieInspectionDiagnostics.IFinding => ({
          check: CHECK,
          key: `${pose.name}:${verdict.regions[0]}|${verdict.regions[1]}`,
          code: verdict.verdict,
          paths: verdict.paths,
          category: verdict.verdict === "defect" ? "error" : "warning",
          confidence: "confirmed",
          message: `${pose.name}: ${verdict.regions[0]} and ${verdict.regions[1]} ${verdict.verdict}${verdict.declared === null ? "" : ` (declared ${verdict.declared})`}${verdict.description}`,
          witness: {
            ...(verdict.pair === null || verdict.pair.depth === null ? {} : { rank: verdict.pair.depth }),
            measurements:
              verdict.pair === null
                ? []
                : [
                    {
                      name: "crossings",
                      value: verdict.pair.crossings,
                      unit: "pairs",
                    },
                    {
                      name: "crossing area",
                      value: verdict.pair.crossingArea,
                      unit: "m2",
                    },
                    ...(verdict.pair.depth === null ? [] : [{
                      name: "depth",
                      value: verdict.pair.depth,
                      ...(verdict.declared === "press"
                        ? { limit: Tolerance.FILM_SELF }
                        : {}),
                      unit: "m" as const,
                    }]),
                    {
                      name: "contact area",
                      value: verdict.pair.contactArea,
                      unit: "m2",
                    },
                    ...pocketMeasurements(verdict.pair.pockets),
                  ],
          },
        }),
      );
      findings.push({
        check: COST,
        // All views of this placement share one cost key for audit reduction.
        key: `${pose.name}@${placementTime}`,
        code: "cost",
        paths: [],
        category: "warning",
        confidence: "confirmed",
        message: `${pose.name}: self-contact preparation and measurement time`,
        witness: {
          measurements: [
            {
              name: "bindPreparations",
              value: stats.bindPreparations,
              unit: "calls",
            },
            {
              name: "anatomyGenerations",
              value: stats.anatomyGenerations,
              unit: "calls",
            },
            { name: "poseUpdates", value: stats.poseUpdates, unit: "calls" },
            { name: "contact preparation", value: bake, unit: "ms" },
            { name: "instance placement", value: placement, unit: "ms" },
            { name: "draw placement", value: drawing, unit: "ms" },
            { name: "contact projection", value: projection, unit: "ms" },
            { name: "active regions", value: regions, unit: "regions" },
            { name: "shifted vertices", value: moved, unit: "vertices" },
            { name: "preparation", value: preparation, unit: "ms" },
            {
              name: "measurement",
              value: measurement.milliseconds,
              unit: "ms",
            },
          ],
        },
      });
      if (parity !== undefined) findings.push(parity);
      return {
        scope: `${person}@contact-matrix`,
        ...(sample.mode === "capture" ? { model } : {}),
        time: sample.time,
        findings,
        coverage: [
          { check: CHECK, key: pose.name, required: false, success: true },
          ...(sample.mode === "capture"
            ? findings.flatMap((
              finding: IAutoMovieInspectionDiagnostics.IFinding,
            ): IAutoMovieInspectionDiagnostics.ICoverage[] =>
              finding.check === CHECK && finding.paths.length !== 0
                ? [{ check: CHECK, key: finding.key, paths: finding.paths, required: false, success: true }]
                : [])
            : []),
        ],
      };
    },
    seek: async (seconds: number): Promise<void> => {
      const frame: IFrame =
        frames[Math.max(0, Math.min(frames.length - 1, Math.floor(seconds)))]!;
      const pose: IHumanCaptureContactPose = poses[frame.pose]!;
      if (placed !== frame.pose) {
        measured = undefined;
        const start: number = performance.now();
        const sample: IAutoMovieMotionSample = samples.get(frame.action)!;
        projection = 0;
        regions = 0;
        moved = 0;
        AutoMovieRenderSceneMotion.applyWeights(
          instance.model.object,
          weights.get(frame.action)!,
        );
        instance.applyPose(
          sample.pose,
          (elapsed: number, selected: number, vertices: number): void => {
            projection += elapsed;
            regions += selected;
            moved += vertices;
          },
        );
        root.updateMatrixWorld(true);
        drawing = performance.now() - start;
        placed = frame.pose;
        shown = frame.pose;
        placementTime = seconds;
      }
      // Before and after share their camera. Derive its position from the
      // same posed bones, independent of the contact displacement.
      if (frame.whole || pose.closeup === null)
        place(input.centre, input.neutralDistance, frame.view);
      else {
        const framing: IHumanCaptureFraming = frameRegion(
          instance.model.bones, frame.action, pose.closeup,
        );
        place(framing.centre, framing.distance, frame.view, input.neutralDistance);
      }
    },
    dispose: (): void => {
      readback?.dispose();
      probe.dispose();
      input.dispose();
    },
  };
}

/** One pose's measured self-contact and how it stands. */
interface IMeasured extends IHumanContactInspection {
  /** Comparison on the first offscreen inspection of the pose. */
  parity?: IAutoMovieInspectionDiagnostics.IFinding;
  /** Each pair's measured witness, shared by every view of the placement. */
  verdicts: (IHumanSelfContactVerdict & ReturnType<typeof readHumanContactWitness>)[];
}

const CHECK: string = "human.self-contact";
const COST: string = "human.self-contact.cost";
const DEFECT: string = "contact/defect";
const DECLARED: string = "contact/declared";
