import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { REVIEW_OPTIONS } from "./REVIEW_OPTIONS";

/** Record inspector playback or write or reopen a file-bound review. */
export const REVIEW_COMMAND: IHostCommand = {
  name: "review",
  summary:
    "Record inspector playback in real time, or mark a place in a rendered film.",
  forms: [
    "review --url <address> --seconds <s> [--out <dir>]",
    "review --file <video> (--at <s> | --from <s> --to <s>) --note <text> [options]",
    "review --mark <review.json> [--file <video>] [--out <dir>]",
    "review --mark <review.json> --file <video> (--at <s> | --from <s> --to <s>)",
    "                 [options]",
  ],
  options: REVIEW_OPTIONS,
  notes: [
    "Install @automovie/render in the production. Recording also needs playwright-core and its ffmpeg (npx playwright-core install ffmpeg), reopening a mark needs FFmpeg, and a pick needs what a drawn capture needs.",
  ],
  async run({ root, args, signal }: IHostCommandContext): Promise<number> {
    const { runReviewCommand } = await import("./runReviewCommand");
    return runReviewCommand({ root, args, env: process.env, signal });
  },
};
