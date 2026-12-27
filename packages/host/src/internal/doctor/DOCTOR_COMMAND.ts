import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { DOCTOR_OPTIONS } from "./DOCTOR_OPTIONS";

/** Inspect production subjects in Node without a graphics context. */
export const DOCTOR_COMMAND: IHostCommand = {
  name: "doctor",
  summary:
    "Compile subjects in Node and report preparation times, preparation errors and scene findings.",
  forms: ["doctor [options]"],
  options: DOCTOR_OPTIONS,
  async run({ root, args, signal }: IHostCommandContext): Promise<number> {
    const { runDoctorCommand } = await import("./runDoctorCommand");
    return runDoctorCommand(root, args, signal);
  },
};
