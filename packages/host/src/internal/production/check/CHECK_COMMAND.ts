import type { IHostCommand } from "../../command/IHostCommand";
import type { IHostCommandContext } from "../../command/IHostCommandContext";
import { DOCTOR_COMMAND } from "../../doctor/DOCTOR_COMMAND";
import { CHECK_OPTIONS } from "./CHECK_OPTIONS";

/** Read production observations or run and gate declared checks. */
export const CHECK_COMMAND: IHostCommand = {
  name: "check",
  summary: "Read the production's declared checks, run them or gate a stage.",
  forms: ["check [options]"],
  options: CHECK_OPTIONS,
  notes: [
    "check --preflight is another name of doctor and takes its options.",
  ],
  async run({
    root,
    args,
    executable,
    signal,
  }: IHostCommandContext): Promise<number> {
    if (args[0] === "--preflight")
      return DOCTOR_COMMAND.run({
        root,
        args: args.slice(1),
        executable,
        signal,
      });
    const { check } = await import("./check");
    return check({ root, args, env: process.env, signal });
  },
};
