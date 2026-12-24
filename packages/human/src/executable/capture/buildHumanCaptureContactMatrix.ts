import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
} from "@automovie/interface";
import {
  AutoMovieRenderSkinReadback,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderSkinReadback,
} from "@automovie/render";
import type * as THREE from "three";

import type { HumanContactPieceVisitor } from "../../internal/self-contact/HumanContactPieceVisitor";
import type { IHumanContactInspection } from "../../internal/self-contact/IHumanContactInspection";
import type { IHumanSelfContact } from "../../internal/self-contact/IHumanSelfContact";
import type { IHumanSelfContactVerdict } from "../../internal/self-contact/IHumanSelfContactVerdict";
import type { IHumanTissuePlace } from "../../internal/self-contact/IHumanTissuePlace";
import { drawHumanTissue } from "../../internal/self-contact/drawHumanTissue";
import { judgeHumanSelfContact } from "../../internal/self-contact/judgeHumanSelfContact";
import { prepareHumanContactParity } from "../../internal/self-contact/prepareHumanContactParity";
import { prepareHumanSelfContact } from "../../internal/self-contact/prepareHumanSelfContact";
import { readHumanContactWitness } from "../../internal/self-contact/readHumanContactWitness";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureContactPose } from "./IHumanCaptureContactPose";
import type { IHumanCaptureFigure } from "./IHumanCaptureFigure";
import type { IHumanCaptureGroup } from "./IHumanCaptureGroup";
import type { IHumanCaptureSurveyScene } from "./IHumanCaptureSurveyScene";
import { buildHumanCaptureSurvey } from "./buildHumanCaptureSurvey";
import { listHumanCaptureContactPoses } from "./listHumanCaptureContactPoses";
import { listHumanCaptureShots } from "./listHumanCaptureShots";
import { prepareHumanCapturePoses } from "./prepareHumanCapturePoses";

/**
 * Build `<person>@contact-matrix` (#5093): seek across the poses
 * `listHumanCaptureContactPoses` lists, each from its views, one frame per
 * second, then the whole figure of each from around, or from the front where only the
 * face moves. Adjacent views of a pose share one measured surface.
 *
 * The skin is measured on a separate pose instance of the same prepared skin,
 * posed and expressed as the drawn model is. Each region pair's crossing
 * triangles are marked as `contact/defect`, `contact/pressed` where nobody
 * declared a press that the tissue admits, or `contact/declared`, and the soft
 * tissue under the deepest place of each side as `contact/tissue`, anchored to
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
export function buildHumanCaptureContactMatrix(figure: IHumanCaptureFigure, { readback: verifyReadback = true }: {
  /**
   * Run GPU-vs-CPU skin parity readback when `inspectPlaced` receives an
   * `auditRaster`. Defaults to `true` so capture parity gates stay active;
   * pass `false` to skip WebGL readback during CPU-only self-contact surveys.
   */
  readonly readback?: boolean;
} = {}): IHumanCaptureSurveyScene {
  const { person, prepared, instance }: IHumanCaptureFigure = figure;
  const poses: ReadonlyMap<IHumanCaptureAction, IHumanCaptureContactPose> = new Map(
    listHumanCaptureContactPoses({ prepared, pose: prepareHumanCapturePoses(prepared, figure.touch) })
      .map((pose): [IHumanCaptureAction, IHumanCaptureContactPose] => [pose.action, pose]),
  );
  const stood: IHumanCaptureAction[] = [];
  const faced: IHumanCaptureAction[] = [];
  for (const action of poses.keys()) (action.sample.expression === null ? stood : faced).push(action);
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
  let placements: number = 0;
  let counted: number = -1;
  const survey: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, listHumanCaptureShots([
    ...[...poses.values()].map(({ action, of, from }): IHumanCaptureGroup => ({ actions: [action], of, ...(from && { from }) })),
    { actions: stood, of: ["body"] },
    { actions: faced, of: ["body"], from: ["front"] },
  ]), {
    onContact: (elapsed: number, selected: number, vertices: number): void => {
      // A new placement starts its own count.
      if (counted !== placements) {
        [projection, regions, moved] = [0, 0, 0];
        counted = placements;
      }
      projection += elapsed;
      regions += selected;
      moved += vertices;
    },
    onPlaced: (_: IHumanCaptureAction, milliseconds: number): void => {
      measured = undefined;
      drawing = milliseconds;
      ++placements;
    },
  });

  function measure(): IMeasured {
    if (measured !== undefined) return measured;
    const start: number = performance.now();
    const { action, declarations }: IHumanCaptureContactPose = poses.get(survey.shown().action)!;
    // The probe resolves the original channels itself. Replace both
    // halves together so a previous expression cannot enter this pose.
    const update: IAutoMovieHumanSkinInstanceUpdateResult = probe.restore({
      revision: probe.poseRevision,
      pose: action.sample.pose,
      expressionWeights: Object.fromEntries(
        (action.sample.expression?.blendshapes ?? []).map(({ channel, weight }) => [channel, weight]),
      ),
    });
    if (!update.success)
      throw new Error(`Contact pose ${action.name}: ${update.errors.map((e) => e.reason).join("; ")}`);
    const restored: number = performance.now() - start;
    const inspection: ReturnType<IHumanSelfContact["inspect"]> = contact.inspect(
      probe,
    );
    if (inspection.kind === "unknown")
      throw new Error("The contact pose belongs to a different preparation.");
    measured = {
      ...inspection,
      placement: restored + inspection.placement,
      verdicts: judgeHumanSelfContact(
        inspection.measurement.pairs,
        declarations,
        (pair) => contact.tissue(pair, inspection.positions),
      )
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
    const current: IMeasured = measure();
    if (current.parity !== undefined) return;
    const reader: IAutoMovieRenderSkinReadback =
      readback ??= AutoMovieRenderSkinReadback.prepare(instance.model);
    compare ??= prepareHumanContactParity(prepared);
    current.parity = compare(
      survey.shown().action.name,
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
    pockets: AutoMovieGeometryMeshInspectionOperations.IRegionContactDepth["pockets"],
  ): IAutoMovieInspectionDiagnostics.IMeasurement[] {
    const readings: IAutoMovieInspectionDiagnostics.IMeasurement[] = [];
    if (pockets === null) return readings;
    for (const side of [0, 1] as const) {
      const pocket: AutoMovieGeometryMeshInspectionOperations.IRegionContactPocket | null = pockets[side];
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

  function tissueMeasurements(
    places: IHumanSelfContactVerdict["places"],
  ): IAutoMovieInspectionDiagnostics.IMeasurement[] {
    return (places ?? []).flatMap((
      { tissue }: IHumanTissuePlace,
      side: number,
    ): IAutoMovieInspectionDiagnostics.IMeasurement[] =>
      tissue === null ? [] : [{
        name: (side === 0 ? "first" : "second") + " region tissue",
        value: tissue.thickness,
        unit: "m",
      }]);
  }

  return {
    ...survey,
    markKinds: [DEFECT, PRESSED, DECLARED, TISSUE],
    marks: (): readonly IAutoMovieMark[] => {
      const { positions, verdicts } = measure();
      return verdicts.flatMap(
        (verdict: IHumanSelfContactVerdict): IAutoMovieMark[] => {
          if (verdict.pair === null || verdict.pair.crossings === 0) return [];
          const defect: boolean = verdict.verdict !== "declared";
          const pressed: boolean = verdict.verdict === "pressed";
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
          const path: string = `${person}/contact/${verdict.regions[0]}/${verdict.regions[1]}`;
          const tissue: number[] = (verdict.places ?? []).flatMap((place) =>
            drawHumanTissue(place, contact.indices, positions));
          return [
            ...(tissue.length === 0 ? [] : [{
              path: `${path}/tissue`,
              kind: TISSUE,
              label: "soft tissue over the bone",
              color: 0x3e63dd,
              shape: { type: "segments" as const, points: tissue },
              flagged: false,
              anchor: person,
            }]),
            {
              path,
              kind: pressed ? PRESSED : defect ? DEFECT : DECLARED,
              label: verdict.verdict === "unmeasured" ? "self-contact of unknown depth or limit" : pressed ? "press that nobody declared" : defect ? "self-contact defect" : "declared self-contact",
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
      const pose: IHumanCaptureAction = survey.shown().action;
      if (verifyReadback && sample.auditRaster !== undefined)
        compareSkin(sample.auditRaster.renderer);
      const { measurement, verdicts, placement, parity, model } = measure();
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
                      ...(verdict.limit === null || verdict.declared === "touch"
                        ? {}
                        : { limit: verdict.limit }),
                      unit: "m" as const,
                    }]),
                    {
                      name: "contact area",
                      value: verdict.pair.contactArea,
                      unit: "m2",
                    },
                    ...pocketMeasurements(verdict.pair.pockets),
                    ...tissueMeasurements(verdict.places),
                  ],
          },
        }),
      );
      findings.push({
        check: COST,
        // All views of this placement share one cost key for audit reduction.
        key: `${pose.name}@${placements}`,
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
    dispose: (): void => {
      readback?.dispose();
      probe.dispose();
      figure.dispose();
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
const PRESSED: string = "contact/pressed";
const DECLARED: string = "contact/declared";
const TISSUE: string = "contact/tissue";
