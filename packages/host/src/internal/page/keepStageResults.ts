import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import * as path from "node:path";
import { Deserializer, Serializer } from "node:v8";

import { readErrorCode } from "../file/readErrorCode";
import type { IKeptStages } from "./IKeptStages";
import type { IStageKeeper } from "./IStageKeeper";

/**
 * Keep the results of stages in a folder.
 *
 * An entry's name is the digest of the stage's program, the JavaScript engine and
 * the input. Report damaged entries before recomputing them.
 */
export function keepStageResults(
  { folder, programs, whole, wrote, trial: current }: IKeptStages,
): IStageKeeper {
  return <I, O>(stage: string, run: (input: I) => O, input: I): O => {
    const trial = current?.();
    trial?.debit("occurrences");
    const program: string | undefined = Object.hasOwn(programs, stage)
      ? programs[stage]
      : whole;
    if (program === undefined) {
      trial?.dispatch("builds");
      return run(input);
    }
    const file: string = path.join(
      folder,
      digest(
        AutoMovieGeometryPlainContentOperations.writePlainBytes([
          stage,
          program,
          process.versions.v8,
          input,
        ]), trial,
      ).toString("hex"),
    );
    const cached = read<O>(file, stage, trial);
    if (cached) return cached.value;
    trial?.dispatch("builds");
    const value: O = run(input);
    const writer: Serializer = new Serializer();
    writer.writeHeader();
    writer.writeValue(value);
    const entry: Buffer = writer.releaseBuffer();
    const drop = trial?.hold(entry.buffer);
    try {
      trial?.dispatch("writes");
      trial?.debit("traversed", DIGEST + entry.length);
      write(file, entry, trial);
    } finally {
      drop?.();
    }
    wrote?.(DIGEST + entry.length);
    return value;
  };
}

/** Keep the backing store charged until the last read, including deserialization. */
function read<O>(
  file: string,
  stage: string,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): { readonly value: O } | undefined {
  let entry: Buffer;
  try {
    trial?.dispatch("reads");
    entry = readFileSync(file);
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return undefined;
    throw error;
  }
  const drop = trial?.hold(entry.buffer);
  try {
    trial?.debit("traversed", entry.length);
    trial?.dispatch("verifications");
    const bytes: Buffer = entry.subarray(DIGEST);
    if (!digest(bytes, trial).equals(entry.subarray(0, DIGEST))) {
      trial?.dispatch("fallbacks");
      process.stderr.write(`The stored stage ${stage} at ${file} is damaged and is computed again.\n`);
      return undefined;
    }
    const now: Date = new Date();
    try {
      utimesSync(file, now, now);
    } catch (error) {
      // Another process may have dropped it meanwhile.
      if (readErrorCode(error) !== "ENOENT") throw error;
    }
    trial?.debit("traversed", bytes.length);
    const reader: Deserializer = new Deserializer(bytes);
    reader.readHeader();
    return { value: reader.readValue() as O };
  } finally {
    drop?.();
  }
}

/** The file takes its name only when it is whole. */
function write(file: string, bytes: Buffer, trial?: IAutoMovieCompilerJobRequest.ITrial): void {
  mkdirSync(path.dirname(file), { recursive: true });
  const staged: string = path.join(path.dirname(file), randomUUID());
  try {
    // One after the other, for a result can be too large to hold twice.
    const target: number = openSync(staged, "wx");
    try {
      writeFileSync(target, digest(bytes, trial));
      writeFileSync(target, bytes);
    } finally {
      closeSync(target);
    }
    renameSync(staged, file);
  } finally {
    rmSync(staged, { force: true });
  }
}

function digest(bytes: Uint8Array, trial?: IAutoMovieCompilerJobRequest.ITrial): Buffer {
  const drop = trial?.hold(bytes.buffer);
  try {
    trial?.debit("operations", bytes.byteLength);
    trial?.debit("traversed", bytes.byteLength);
    return createHash("sha256").update(bytes).digest();
  } finally {
    drop?.();
  }
}

/** Bytes of a SHA-256 digest. */
const DIGEST: number = 32;
