/**
 * The options `automovie render` takes for itself, written `--<name>`; of the
 * capture request grammar the command takes only `subject`, the subject
 * rendered, and `passes`, the control channels drawn beside the film at every
 * frame.
 */
export const RENDER_OPTIONS: readonly string[] = [
  "module",
  "props",
  "out",
  "backend",
  "timeout-ms",
  "supersample",
  "background",
  "track",
  "checkpoint-dir",
  "checkpoint-identity",
];
