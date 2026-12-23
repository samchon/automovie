import type { IHostCommand } from "../../command/IHostCommand";
import type { IHostCommandContext } from "../../command/IHostCommandContext";
import { CHECK_OPTIONS } from "./CHECK_OPTIONS";

/** Read production observations or run and gate declared checks. */
export const CHECK_COMMAND: IHostCommand = {
  name: "check",
  summary: "Read the production's declared checks, run them or gate a stage.",
  forms: ["check [options]"],
  options: CHECK_OPTIONS,
  async run({ root, args }: IHostCommandContext): Promise<number> {
    const { check } = await import("./check");
    return check({ root, args, env: process.env });
  },
};
