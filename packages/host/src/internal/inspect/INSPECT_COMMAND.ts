import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { PAGE_NOTES } from "../page/PAGE_NOTES";
import { INSPECT_HOST_OPTIONS } from "./INSPECT_HOST_OPTIONS";

/** Serve the inspector page for a production or package subject module. */
export const INSPECT_COMMAND: IHostCommand = {
  name: "inspect",
  summary: "Serve the inspector page over a module's subjects until Ctrl+C.",
  forms: ["inspect --module <file> [options] [<capture request>]"],
  options: INSPECT_HOST_OPTIONS,
  notes: [
    "Install @automovie/render, @automovie/viewer, react, react-dom and vite beside the module.",
    ...PAGE_NOTES,
  ],
  async run({
    root,
    args,
    executable,
    signal,
  }: IHostCommandContext): Promise<number> {
    const { runInspectCommand } = await import("./runInspectCommand");
    return runInspectCommand({ root, args, executable, signal });
  },
};
