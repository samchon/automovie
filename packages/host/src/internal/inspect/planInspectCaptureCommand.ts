import * as fs from "node:fs";

/**
 * The capture command an inspector page offers to copy: the launcher's
 * executable run by this Node when it is built, else the `automovie` bin, with
 * the session's module and props.
 */
export function planInspectCaptureCommand(props: {
  /** The launcher's executable, whether or not it is built. */
  executable: string;
  module: string;
  props: string | null;
}): [string, ...string[]] {
  const [command, ...launch]: readonly [string, ...string[]] = fs.existsSync(
    props.executable,
  )
    ? [process.execPath, props.executable]
    : ["automovie"];
  return [
    command,
    ...launch,
    "capture",
    `--module=${props.module}`,
    ...(props.props === null ? [] : [`--props=${props.props}`]),
  ];
}
