import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { EXPORT_OPTIONS } from "./EXPORT_OPTIONS";
import type { IExportCommandOutput } from "./IExportCommandOutput";

/** Preview a portable delivery or write it to a new directory. */
export const EXPORT_COMMAND: IHostCommand = {
  name: "export",
  summary: "Preview or write a portable delivery of a scene, model or cut.",
  forms: [
    "export --module <file> --preview [options]",
    "export --module <file> --out <new-dir> [--report <name.json>] [options]",
  ],
  options: EXPORT_OPTIONS,
  notes: [
    "Install @automovie/exchange in the production. No browser is needed.",
    "The module exports a typed exportRequest, which sets the subject, evaluation, loss policy and limits, and the exportSource it reads. Add resolveExportResource for external image bytes. To hand a cut to an editing application, export exportTimeline instead. For a format of your own, export an exportWriter.",
  ],
  async run({ root, args, signal }: IHostCommandContext): Promise<number> {
    const { runExportCommand } = await import("./runExportCommand");
    const output: IExportCommandOutput = await runExportCommand(root, args, signal);
    if (output.exitCode === 0) console.log(output.line);
    else console.error(output.line);
    return output.exitCode;
  },
};
