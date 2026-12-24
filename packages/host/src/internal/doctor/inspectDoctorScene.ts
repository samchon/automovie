import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as Render from "@automovie/render";

import type { IDoctorTimes } from "./IDoctorTimes";

/**
 * Inspect the scene at each planned second without a renderer or a whole-film
 * verdict scan.
 *
 * A finding is printed once with the first and the last second that has it.
 * Every check that did not run is printed, grouped by the code of its cause
 * with the first reason, or by the reason of a check that gives no code.
 *
 * @returns Whether no second has a blocking finding or lacks a required check.
 */
export async function inspectDoctorScene(
  scene: Render.IAutoMovieRenderDrawScene,
  render: Pick<typeof Render, "AutoMovieRenderDraw" | "AutoMovieRenderDelivery">,
  times: IDoctorTimes,
  write: (line: string) => void,
): Promise<boolean> {
  interface IFound {
    readonly finding: IAutoMovieInspectionDiagnostics.IFinding;
    readonly first: number;
    last: number;
    frames: number;
  }
  interface IMissing {
    readonly heading: string;
    readonly paths: Set<string>;
    required: boolean;
  }
  scene.prepareInspection?.("preflight");
  const found: Map<string, IFound> = new Map();
  const missing: Map<string, IMissing> = new Map();
  let success: boolean = true;
  for (const seconds of times.seconds) {
    await scene.seek(seconds);
    const diagnostics: IAutoMovieInspectionDiagnostics | undefined =
      render.AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
        scene,
        seconds,
        "capture",
      );
    if (diagnostics === undefined) {
      write(
        "Inspection unavailable. The scene has no placed inspection reader.",
      );
      return false;
    }
    for (const finding of diagnostics.findings) {
      if (render.AutoMovieRenderDelivery.isBlockingInspectionFinding(finding))
        success = false;
      const key: string = JSON.stringify([
        finding.check,
        finding.key,
        finding.code,
        finding.paths,
      ]);
      const prior: IFound | undefined = found.get(key);
      if (prior === undefined)
        found.set(key, { finding, first: seconds, last: seconds, frames: 1 });
      else {
        prior.last = seconds;
        ++prior.frames;
      }
    }
    for (const coverage of diagnostics.coverage) {
      if (coverage.success) continue;
      const required: boolean =
        render.AutoMovieRenderDelivery.isUnresolvedRequiredCoverage(coverage);
      if (required) success = false;
      const key: string = JSON.stringify([
        coverage.check,
        coverage.type,
        coverage.code ?? null,
        coverage.code === undefined ? coverage.reason : null,
      ]);
      let group: IMissing | undefined = missing.get(key);
      if (group === undefined) {
        group = {
          heading: `${coverage.check} ${coverage.type}: ${coverage.reason}`,
          paths: new Set(),
          required,
        };
        missing.set(key, group);
      }
      group.required ||= required;
      group.paths.add(coverage.paths?.join(", ") ?? coverage.key);
    }
  }
  const count: number = times.seconds.length;
  write(
    `inspected ${count} ${count === 1 ? "frame" : "frames"} from ${times.seconds[0]} s to ${times.seconds.at(-1)} s${times.omitted === 0 ? "" : `; ${times.omitted} more were left out, name them with --time or --every`}`,
  );
  for (const { finding, first, last, frames } of found.values())
    write(
      `${finding.code} ${finding.paths.join(", ")} ${finding.message} (${first === last ? `${first} s` : `${first} s to ${last} s, ${frames} frames`})`,
    );
  for (const { heading, paths, required } of missing.values())
    write(
      `not checked${required ? ", required" : ""}: ${heading} ${paths.size} ${paths.size === 1 ? "item" : "items"}: ${[...paths].slice(0, SHOWN).join("; ")}${paths.size > SHOWN ? "; ..." : ""}`,
    );
  return success;
}

/** Items named for each reason; the line gives the number of all. A choice. */
const SHOWN: number = 5;
