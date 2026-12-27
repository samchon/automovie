import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { PAGE_NOTES } from "../page/PAGE_NOTES";
import { CAPTURE_OPTIONS } from "./CAPTURE_OPTIONS";

/** Capture a production subject or stills from an encoded video file. */
export const CAPTURE_COMMAND: IHostCommand = {
  name: "capture",
  summary:
    "Capture stills, contact sheets and a record from a subject or a video file.",
  forms: [
    "capture --module <file> [options] [<capture request>]",
    "capture --file <video> [--out <dir>] [<capture request>]",
    "capture --retained <record> --record-sha256 <hex> --frames <first>:<end>",
    "                  --subject <name> (--projection-key <key> |",
    "                  --video-sha256 <hex> --stream <n>) [options]",
    "capture --review-rate <n>[/<d>] --review-frames <first>:<last>",
    "                  [--decisive <a>:<b>,...]",
  ],
  options: CAPTURE_OPTIONS,
  notes: [
    "Install @automovie/render in the production, with vite and playwright-core to draw a subject and FFmpeg to read a video.",
    ...PAGE_NOTES,
  ],
  async run({ root, args, signal }: IHostCommandContext): Promise<number> {
    const { runCaptureCommand } = await import("./runCaptureCommand");
    return runCaptureCommand({ root, args, env: process.env, signal });
  },
};
