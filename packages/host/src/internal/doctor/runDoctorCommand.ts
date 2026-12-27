import type { IAutoMoviePreparationHost } from "@automovie/interface";
import type * as Render from "@automovie/render";
import { readFile } from "node:fs/promises";
import * as path from "node:path";

import { AutoMovieHostProduction } from "../../production/AutoMovieHostProduction";
import { checkInterruption } from "../command/checkInterruption";
import { describeCliError } from "../command/describeCliError";
import { parseHostOptions } from "../command/parseHostOptions";
import { parseJsonFile } from "../file/parseJsonFile";
import { awaitProductionLoad } from "../production/imports/awaitProductionLoad";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { DOCTOR_OPTIONS } from "./DOCTOR_OPTIONS";
import type { IDoctorModule } from "./IDoctorModule";
import type { IDoctorTimes } from "./IDoctorTimes";
import type { IPreparationReport } from "./IPreparationReport";
import { inspectDoctorScene } from "./inspectDoctorScene";
import { observeDoctorPreparation } from "./observeDoctorPreparation";
import { planDoctorTimes } from "./planDoctorTimes";
import { readDoctorNumber } from "./readDoctorNumber";
import { requestDoctorTimes } from "./requestDoctorTimes";

/**
 * Load Node-compatible subjects and report all selected mounts, including refusals.
 *
 * @param signal Stops the run before the next subject, and the wait for the
 *   subject that is being prepared.
 */
export async function runDoctorCommand(
  root: string,
  args: readonly string[],
  signal?: AbortSignal,
): Promise<number> {
  const options: ReadonlyMap<string, readonly string[]> = parseHostOptions(
    "doctor",
    args,
    DOCTOR_OPTIONS,
  );
  const module: string =
    options.get("module")?.[0] ?? readProductionLayout(root).subjects;
  const file: string | undefined = options.get("props")?.[0];
  const props: unknown =
    file === undefined
      ? null
      : parseJsonFile(await readFile(path.resolve(root, file), "utf8"), file);
  const limit: string | undefined = options.get("budget-ms")?.[0];
  const budget: number | undefined =
    limit === undefined
      ? undefined
      : readDoctorNumber("budget-ms", limit, "zero");
  const render: typeof Render = AutoMovieHostProduction.loadModule(
    root,
    "@automovie/render",
  );
  const host: IAutoMoviePreparationHost =
    globalThis as IAutoMoviePreparationHost;
  const previous: IAutoMoviePreparationHost["__automovieMotionProgress"] =
    host.__automovieMotionProgress;
  const report: IPreparationReport = observeDoctorPreparation(
    console.log,
    budget,
  );
  host.__automovieMotionProgress = report.observe;
  let success: boolean = true;
  try {
    const entry: IDoctorModule = await AutoMovieHostProduction.importModule(
      root,
      path.resolve(root, module),
      signal,
    );
    const offered: Readonly<
      Record<string, Render.IAutoMovieRenderDrawSubject>
    > = entry.subjects(props);
    const names: readonly string[] =
      options.get("subject") ?? Object.keys(offered);
    if (names.length === 0) throw new Error(`${module} offers no subjects`);
    for (const name of names) {
      if (!Object.hasOwn(offered, name))
        throw new Error(`Unknown subject ${name} in ${module}`);
      await checkInterruption(signal);
      console.log(`subject ${name}`);
      const subjectReport: IPreparationReport = observeDoctorPreparation(
        console.log,
        budget,
      );
      host.__automovieMotionProgress = subjectReport.observe;
      const start: number = performance.now();
      try {
        const scene: Render.IAutoMovieRenderDrawScene =
          await awaitProductionLoad(
            signal,
            async (): Promise<Render.IAutoMovieRenderDrawScene> =>
              offered[name]!.create(),
          );
        try {
          await checkInterruption(signal);
          const times: IDoctorTimes =
            requestDoctorTimes(options, scene.durationSeconds) ??
            planDoctorTimes(
              scene,
              render.AutoMovieRenderScrub.frameTimes(
                scene.fps,
                scene.durationSeconds,
              ),
            );
          if (!(await inspectDoctorScene(scene, render, times, console.log)))
            success = false;
        } finally {
          scene.dispose();
        }
      } catch (error) {
        signal?.throwIfAborted();
        process.stderr.write(describeCliError(error));
        success = false;
      } finally {
        host.__automovieMotionProgress = report.observe;
        if (!subjectReport.finish()) success = false;
      }
      console.log(
        `preflight ${name} ${(performance.now() - start).toFixed(1)} ms`,
      );
    }
  } finally {
    if (previous === undefined) delete host.__automovieMotionProgress;
    else host.__automovieMotionProgress = previous;
    if (!report.finish()) success = false;
  }
  return success ? 0 : 1;
}
