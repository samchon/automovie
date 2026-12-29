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
  { folder, programs, wrote }: IKeptStages,
): IStageKeeper {
  return <I, O>(stage: string, run: (input: I) => O, input: I): O => {
    const program: string | undefined = Object.hasOwn(programs, stage)
      ? programs[stage]
      : undefined;
    if (program === undefined) return run(input);
    const file: string = path.join(
      folder,
      digest(
        AutoMovieGeometryPlainContentOperations.writePlainBytes([
          stage,
          program,
          process.versions.v8,
          input,
        ]),
      ).toString("hex"),
    );
    const bytes: Buffer | undefined = read(file, stage);
    if (bytes !== undefined) {
      const reader: Deserializer = new Deserializer(bytes);
      reader.readHeader();
      return reader.readValue() as O;
    }
    const value: O = run(input);
    const writer: Serializer = new Serializer();
    writer.writeHeader();
    writer.writeValue(value);
    const entry: Buffer = writer.releaseBuffer();
    write(file, entry);
    wrote?.(DIGEST + entry.length);
    return value;
  };
}

/** The whole entry behind its digest. */
function read(file: string, stage: string): Buffer | undefined {
  let entry: Buffer;
  try {
    entry = readFileSync(file);
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return undefined;
    throw error;
  }
  const bytes: Buffer = entry.subarray(DIGEST);
  if (!digest(bytes).equals(entry.subarray(0, DIGEST))) {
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
  return bytes;
}

/** The file takes its name only when it is whole. */
function write(file: string, bytes: Buffer): void {
  mkdirSync(path.dirname(file), { recursive: true });
  const staged: string = path.join(path.dirname(file), randomUUID());
  try {
    // One after the other, for a result can be too large to hold twice.
    const target: number = openSync(staged, "wx");
    try {
      writeFileSync(target, digest(bytes));
      writeFileSync(target, bytes);
    } finally {
      closeSync(target);
    }
    renameSync(staged, file);
  } finally {
    rmSync(staged, { force: true });
  }
}

function digest(bytes: Uint8Array): Buffer {
  return createHash("sha256").update(bytes).digest();
}

/** Bytes of a SHA-256 digest. */
const DIGEST: number = 32;
