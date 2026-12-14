import type { IAutoMoviePreparationHost } from "@automovie/interface";
import type {
  AutoMovieRenderDrawSubjects,
  IAutoMovieRenderDrawScene,
} from "@automovie/render";
import { readFile } from "node:fs/promises";
import * as path from "node:path";
import { parseArgs } from "node:util";

import { describeCliError } from "../command/describeCliError";
import { parseJsonFile } from "../file/parseJsonFile";
import { importProductionModule } from "../production/imports/importProductionModule";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { IDoctorModule } from "./IDoctorModule";
import type { IDoctorOptions } from "./IDoctorOptions";
import { inspectDoctorScene } from "./inspectDoctorScene";
import { observeDoctorPreparation } from "./observeDoctorPreparation";

/** Load Node-compatible subjects and report all selected mounts, including refusals. */
export async function runDoctorCommand(root: string, args: readonly string[]): Promise<number> {
  const options: IDoctorOptions = parseArgs({
    args: [...args],
    options: {
      module: { type: "string", multiple: true },
      subject: { type: "string", multiple: true },
      props: { type: "string", multiple: true },
    },
  }).values;
  for (const [key, values] of Object.entries(options))
    if (values.length !== 1 || values[0]!.trim() === "")
      throw new Error(`doctor needs one nonempty value for --${key}`);
  const module: string = options.module?.[0] ?? "src/subjects.ts";
  const file: string | undefined = options.props?.[0];
  const props: unknown = file === undefined ? null :
    parseJsonFile(await readFile(path.resolve(root, file), "utf8"), file);
  const render: typeof import("@automovie/render") =
    loadProductionDependency(root, "@automovie/render");
  const host: IAutoMoviePreparationHost = globalThis as IAutoMoviePreparationHost;
  const previous: IAutoMoviePreparationHost["__automovieMotionProgress"] =
    host.__automovieMotionProgress;
  const report: ReturnType<typeof observeDoctorPreparation> =
    observeDoctorPreparation(console.log);
  host.__automovieMotionProgress = report.observe;
  let success: boolean = true;
  try {
    const entry: IDoctorModule = await importProductionModule(root, path.resolve(root, module));
    const offered: ReturnType<AutoMovieRenderDrawSubjects> = entry.subjects(props);
    const names: readonly string[] = options.subject ?? Object.keys(offered);
    if (names.length === 0) throw new Error(`${module} offers no subjects`);
    for (const name of names) {
      if (!Object.hasOwn(offered, name))
        throw new Error(`Unknown subject ${name} in ${module}`);
      console.log(`subject ${name}`);
      const subjectReport: ReturnType<typeof observeDoctorPreparation> =
        observeDoctorPreparation(console.log);
      host.__automovieMotionProgress = subjectReport.observe;
      const start: number = performance.now();
      try {
        const scene: IAutoMovieRenderDrawScene = await offered[name]!.create();
        try {
          if (!await inspectDoctorScene(scene, render, console.log))
            success = false;
        } finally {
          scene.dispose();
        }
      } catch (error) {
        process.stderr.write(describeCliError(error));
        success = false;
      } finally {
        host.__automovieMotionProgress = report.observe;
        if (!subjectReport.finish()) success = false;
      }
      console.log(`preflight ${name} ${(performance.now() - start).toFixed(1)} ms`);
    }
  } finally {
    if (previous === undefined) delete host.__automovieMotionProgress;
    else host.__automovieMotionProgress = previous;
    if (!report.finish()) success = false;
  }
  return success ? 0 : 1;
}
