import type {
  IAutoMovieCompilerRegistry, IAutoMovieConstructionDiagnostic, IAutoMovieHumanError,
  IAutoMovieInspectionDiagnostics, IAutoMovieModelReader,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";

/** Keep the findings of a drawable person beside the checks of each settled pose. */
export function reportHumanInspection(
  scene: IAutoMovieRenderDrawScene, scope: string, input: readonly IAutoMovieHumanError[],
  notes: readonly IAutoMovieConstructionDiagnostic[] = [],
  assembly: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [],
): IAutoMovieRenderDrawScene {
  if (!input.length && !notes.length && !assembly.length) return scene;
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  for (const [index, error] of input.entries())
    findings.push({
      check: "human.parameters", key: String(index), code: error.kind, category: error.severity,
      paths: [error.path], confidence: "confirmed", message: error.reason, witness: {},
    });
  for (const [index, note] of notes.entries())
    findings.push({
      check: "human.construction", key: String(index), code: note.contract, category: "error",
      paths: [note.node], confidence: "confirmed", message: note.detail, witness: {},
    });
  for (const [index, finding] of assembly.entries())
    findings.push({
      check: finding.producer, key: String(index), code: finding.kind, category: finding.severity,
      paths: [[...finding.via?.flatMap(({ segments }) => segments) ?? [], ...finding.segments].join(".")],
      confidence: "confirmed", message: finding.reason, witness: {},
    });
  const coverage = findings.map(({ check, key, paths }) => ({
    check, key, paths, required: false, success: true as const,
  }));
  const inspect = scene.inspectPlaced;
  scene.inspectPlaced = (sample) => {
    const pose = inspect?.call(scene, sample);
    return pose ? {
      ...pose, findings: [...findings, ...pose.findings], coverage: [...coverage, ...pose.coverage],
    } : { scope, time: sample.time, findings, coverage };
  };
  return scene;
}
