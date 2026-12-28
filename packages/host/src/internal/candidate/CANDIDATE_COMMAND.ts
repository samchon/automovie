import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { CANDIDATE_OPTIONS } from "./CANDIDATE_OPTIONS";

/** Record or summarize a production's first delivery candidates. */
export const CANDIDATE_COMMAND: IHostCommand = {
  name: "candidate",
  summary: "Record or summarize the production's first delivery candidates.",
  forms: [
    "candidate open --output <name> --commission <kind> --production <mode>",
    "candidate present --output <name> (--report <path> | --file <path>)",
    "                  --mode <mode> --scope <text> --decision <text> [options]",
    "candidate request --output <name> --type <kind> --note <text> [--mark <path>]",
    "candidate complete --output <name>",
    "candidate rate <record>...",
  ],
  options: CANDIDATE_OPTIONS,
  async run({ root, args, signal }: IHostCommandContext): Promise<number> {
    const { runCandidateCommand } = await import("./runCandidateCommand");
    console.log(await runCandidateCommand({ root, args, signal }));
    return 0;
  },
};
