import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { TEST_OPTIONS } from "./TEST_OPTIONS";

/** Run a production's exported test functions. */
export const TEST_COMMAND: IHostCommand = {
  name: "test",
  summary:
    "Run the exported test_ functions of the production's test/features folder.",
  forms: ["test [options]"],
  options: TEST_OPTIONS,
  async run({ root, args }: IHostCommandContext): Promise<number> {
    const { runTestCommand } = await import("./runTestCommand");
    return runTestCommand(root, args);
  },
};
