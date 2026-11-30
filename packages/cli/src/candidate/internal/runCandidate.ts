import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { readErrorCode } from "../../file/internal/readErrorCode";
import type { AutoMovieCliCandidate } from "../AutoMovieCliCandidate";
import type { IAutoMovieCliCandidateChange } from "../IAutoMovieCliCandidateChange";
import type { IAutoMovieCliCandidateRecord } from "../IAutoMovieCliCandidateRecord";
import type { ICandidateCommand } from "./ICandidateCommand";
import { classifyCandidateOutcome } from "./classifyCandidateOutcome";
import { rateCandidateCorrections } from "./rateCandidateCorrections";
import { readCandidateCommand } from "./readCandidateCommand";
import { readCandidateFile } from "./readCandidateFile";
import { updateCandidateRecord } from "./updateCandidateRecord";

/* Dispatch the admitted command and return the text the CLI prints. */
export async function runCandidate(
  props: AutoMovieCliCandidate.IRunProps,
): Promise<string> {
  const root: string = path.resolve(props.root);
  const command: ICandidateCommand = readCandidateCommand(
    props.args,
    props.now ?? new Date().toISOString(),
  );
  if (command.type === "rate") {
    const records: IAutoMovieCliCandidateRecord[] = await Promise.all(
      command.records.map(
        async (file: string): Promise<IAutoMovieCliCandidateRecord> =>
          JSON.parse(
            await readFile(path.resolve(root, file), "utf8"),
          ) as IAutoMovieCliCandidateRecord,
      ),
    );
    return JSON.stringify(rateCandidateCorrections(records), null, 2);
  }
  const file: string = path.join(
    root,
    "docs",
    "acceptance",
    `${command.output}.candidate.json`,
  );
  const change: IAutoMovieCliCandidateChange =
    command.type === "change"
      ? command.change
      : {
          type: "present",
          candidate: {
            ...(await readCandidateFile(root, command.output, command.source)),
            presentedAt: command.at,
            observed: command.observed,
            decision: command.decision,
            unresolved: command.unresolved,
            cost: command.cost,
          },
        };
  const record: IAutoMovieCliCandidateRecord = updateCandidateRecord(
    command.output,
    await readRecord(file),
    change,
  );
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(record, null, 2)}\n`);
  return JSON.stringify({
    record: path.relative(root, file).split(path.sep).join("/"),
    outcome: classifyCandidateOutcome(record),
  });
}

/* A missing file is the state before intake. */
async function readRecord(
  file: string,
): Promise<IAutoMovieCliCandidateRecord | null> {
  try {
    return JSON.parse(
      await readFile(file, "utf8"),
    ) as IAutoMovieCliCandidateRecord;
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
}
