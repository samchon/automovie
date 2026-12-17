import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as Render from "@automovie/render";

/** Inspect the first placement without a renderer or a whole-film verdict scan. */
export async function inspectDoctorScene(
  scene: Render.IAutoMovieRenderDrawScene,
  render: Pick<typeof Render, "AutoMovieRenderDraw" | "AutoMovieRenderDelivery">,
  write: (line: string) => void,
): Promise<boolean> {
  scene.prepareInspection?.("preflight");
  await scene.seek(0);
  const diagnostics: IAutoMovieInspectionDiagnostics | undefined =
    render.AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
      scene,
      0,
      "viewer",
    );
  if (diagnostics === undefined) {
    write(
      "Frame 0 collision coverage unavailable. No placed inspection reader.",
    );
    return false;
  }
  let success: boolean = true;
  for (const finding of diagnostics.findings) {
    write(
      `frame 0 ${finding.code} ${finding.paths.join(", ")} ${finding.message}`,
    );
    if (render.AutoMovieRenderDelivery.isBlockingInspectionFinding(finding))
      success = false;
  }
  for (const coverage of diagnostics.coverage) {
    if (coverage.success) continue;
    const required: boolean = render.AutoMovieRenderDelivery.isUnresolvedRequiredCoverage(
      coverage,
    );
    if (required || coverage.reason.includes("open-surface")) {
      write(
        `frame 0 ${coverage.check} ${coverage.paths?.join(", ") ?? coverage.key} ${coverage.reason}`,
      );
      if (required) success = false;
    }
  }
  return success;
}
