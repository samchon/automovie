import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

import type { AutoMovieHostCandidate } from "../../candidate/AutoMovieHostCandidate";
import type { IAutoMovieHostCandidateChange } from "../../candidate/IAutoMovieHostCandidateChange";
import type { IAutoMovieHostCandidateRate } from "../../candidate/IAutoMovieHostCandidateRate";
import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";
import { checkInterruption } from "../command/checkInterruption";
import { parseJsonFile } from "../file/parseJsonFile";
import { readErrorCode } from "../file/readErrorCode";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { releaseRenderOutput } from "../render/releaseRenderOutput";
import { reserveRenderOutput } from "../render/reserveRenderOutput";
import { assertCandidateRecord } from "./assertCandidateRecord";
import { rateCandidates } from "./rateCandidates";
import { readCandidateFile } from "./readCandidateFile";
import { readCandidateOutcome } from "./readCandidateOutcome";
import { updateCandidateRecord } from "./updateCandidateRecord";

export async function applyCandidate(
  props: AutoMovieHostCandidate.IRunProps,
): Promise<
  IAutoMovieHostCandidateRate[] | AutoMovieHostCandidate.IChangeReceipt
> {
  const root: string = path.resolve(props.root);
  const command: AutoMovieHostCandidate.IOperation = props.operation;
  if (command.type === "rate") {
    const records: IAutoMovieHostCandidateRecord[] = await Promise.all(
      command.records.map(
        async (file: string): Promise<IAutoMovieHostCandidateRecord> =>
          parseJsonFile(
            await readFile(path.resolve(root, file), "utf8"),
            file,
          ) as IAutoMovieHostCandidateRecord,
      ),
    );
    for (const [index, record] of records.entries())
      assertCandidateRecord(record, command.records[index]!);
    return rateCandidates(records);
  }
  const file: string = readProductionLayout(root).candidate(command.output);
  if (!isProductionCheckPathWithin(root, file))
    throw new Error(
      `Candidate output ${JSON.stringify(command.output)} must stay inside ${root}.`,
    );
  const change: IAutoMovieHostCandidateChange =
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
  const recordsDir: string = path.dirname(file);
  await mkdir(recordsDir, { recursive: true });
  const [realRoot, realRecordsDir]: [string, string] = await Promise.all([
    realpath(root),
    realpath(recordsDir),
  ]);
  if (!isProductionCheckPathWithin(realRoot, realRecordsDir))
    throw new Error(
      `Candidate records directory ${recordsDir} must stay inside ${root}.`,
    );
  const staging: string = await mkdtemp(path.join(recordsDir, ".candidate-"));
  const reservation: string = path.join(
    recordsDir,
    `.${path.basename(file)}.lock`,
  );
  let ticket: string | undefined;
  let receipt: AutoMovieHostCandidate.IChangeReceipt | undefined;
  let primary: unknown;
  let hasPrimary: boolean = false;
  const cleanupErrors: unknown[] = [];
  try {
    ticket = await reserveRenderOutput(staging, reservation, file);
    const record: IAutoMovieHostCandidateRecord = updateCandidateRecord(
      command.output,
      await readRecord(file),
      change,
    );
    const pending: string = path.join(staging, path.basename(file));
    await writeFile(pending, `${JSON.stringify(record, null, 2)}\n`, "utf8");
    await checkInterruption(props.signal);
    await rename(pending, file);
    receipt = {
      record: path.relative(root, file).split(path.sep).join("/"),
      outcome: readCandidateOutcome(record),
    };
  } catch (error) {
    primary = error;
    hasPrimary = true;
  } finally {
    try {
      await rm(staging, { recursive: true, force: true });
    } catch (error) {
      cleanupErrors.push(error);
    }
    if (ticket !== undefined) {
      try {
        await releaseRenderOutput(reservation, ticket);
      } catch (error) {
        cleanupErrors.push(error);
      }
    }
  }
  if (hasPrimary) {
    if (cleanupErrors.length > 0)
      throw new AggregateError(
        [primary, ...cleanupErrors],
        "Candidate update and cleanup failed.",
        { cause: primary },
      );
    throw primary;
  }
  if (cleanupErrors.length === 1) throw cleanupErrors[0];
  if (cleanupErrors.length > 1)
    throw new AggregateError(
      cleanupErrors,
      "Candidate cleanup failed.",
      { cause: cleanupErrors[0] },
    );
  return receipt!;
}

/** A missing file is the state before intake. */
async function readRecord(
  file: string,
): Promise<IAutoMovieHostCandidateRecord | null> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
  const record = parseJsonFile(text, file) as IAutoMovieHostCandidateRecord;
  assertCandidateRecord(record, file);
  return record;
}
