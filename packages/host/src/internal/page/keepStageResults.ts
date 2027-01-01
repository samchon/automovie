import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  fstatSync,
  futimesSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readSync,
  renameSync,
  rmSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import * as path from "node:path";
import { Deserializer, Serializer } from "node:v8";

import { isReadOnlyError } from "../file/isReadOnlyError";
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
      trial?.checkpoint?.("archive stage");
      return run(input);
    }
    const file = path.join(folder, stageAddress(stage, program, input, trial));
    const cached = read<O>(file, stage, trial);
    if (cached) return cached.value;
    trial?.dispatch("builds");
    trial?.checkpoint?.("archive stage");
    const value: O = run(input);
    // V8 exposes its exact output only after serialization. Preflight the
    // payload envelope for bounded trials and charge the actual backing below.
    if (trial?.checkpoint) preflightStage(value, trial);
    const writer: Serializer = new Serializer();
    writer.writeHeader();
    writer.writeValue(value);
    const entry: Buffer = writer.releaseBuffer();
    const drop = trial?.hold(entry.buffer);
    try {
      trial?.dispatch("writes");
      trial?.debit("traversed", DIGEST + entry.length);
      trial?.checkpoint?.("archive stage write");
      if (!write(file, entry, trial)) return value;
    } finally {
      drop?.();
    }
    wrote?.(DIGEST + entry.length);
    return value;
  };
}

/** Charge encoder growth while the old and new buffers overlap. */
function stageAddress(
  stage: string,
  program: string,
  input: unknown,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): string {
  const key = ["stage-v2", stage, program, process.versions.v8, input];
  if (!trial) return digest(AutoMovieGeometryPlainContentOperations.writePlainBytes(key)).toString("hex");
  const live = new Set<() => void>();
  let address: string | undefined;
  const failures: unknown[] = [];
  try {
    const bytes = AutoMovieGeometryPlainContentOperations.writePlainBytes(key, (size: number) => {
      const release = trial.reserve(size);
      const drop = (): void => {
        if (live.delete(drop)) release();
      };
      live.add(drop);
      return drop;
    });
    address = digest(bytes, trial).toString("hex");
  } catch (error) {
    failures.push(error);
  }
  for (const release of live)
    try {
      release();
    } catch (error) {
      failures.push(error);
    }
  if (failures.length > 1)
    throw new AggregateError(failures, "Stage addressing failed.", { cause: failures[0] });
  if (failures.length) throw failures[0];
  return address!;
}

/** Allow a tag and two 64-bit fields per value in addition to raw data.
 * This is a payload estimate, not a bound on V8's internal heap. */
function preflightStage(value: unknown, trial: IAutoMovieCompilerJobRequest.ITrial): void {
  const seen = new Set<object>();
  let bytes = 16;
  visit(value);

  function visit(item: unknown): void {
    trial.debit("operations");
    bytes += 17;
    if (typeof item === "string") bytes += 2 * item.length;
    if (typeof item === "bigint") bytes += item.toString(16).length;
    trial.checkpoint?.("stage serialization", bytes);
    if (!item || typeof item !== "object" || seen.has(item)) return;
    seen.add(item);
    if (ArrayBuffer.isView(item)) visit(item.buffer);
    else if (item instanceof ArrayBuffer) {
      bytes += item.byteLength;
      trial.checkpoint?.("stage serialization", bytes);
    } else if (item instanceof Map) {
      for (const [key, child] of item) {
        visit(key);
        visit(child);
      }
    } else if (item instanceof Set) {
      for (const child of item) visit(child);
    } else {
      for (const key in item) {
        if (!Object.hasOwn(item, key)) continue;
        const descriptor = Object.getOwnPropertyDescriptor(item, key)!;
        if (!("value" in descriptor)) throw new TypeError("Expected plain stage data.");
        visit(key);
        visit(descriptor.value);
      }
    }
  }
}

/** Keep the backing store charged until the last read, including deserialization. */
function read<O>(
  file: string,
  stage: string,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): { readonly value: O } | undefined {
  trial?.dispatch("reads");
  let descriptor: number;
  try {
    descriptor = openSync(file, "r");
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return undefined;
    throw error;
  }
  let drop: (() => void) | undefined;
  let result: { readonly value: O } | undefined;
  const failures: unknown[] = [];
  try {
    const { size } = fstatSync(descriptor);
    trial?.checkpoint?.("archive stage read", size);
    drop = trial?.reserve(size);
    trial?.debit("traversed", size);
    trial?.checkpoint?.("archive stage bytes");
    const entry = Buffer.allocUnsafeSlow(size);
    let offset = 0;
    while (offset < size) {
      const count = readSync(descriptor, entry, offset, size - offset, offset);
      if (count === 0) break;
      offset += count;
    }
    trial?.dispatch("verifications");
    const bytes: Buffer = entry.subarray(DIGEST);
    if (offset !== size || !digest(bytes, trial, file).equals(entry.subarray(0, DIGEST))) {
      trial?.dispatch("fallbacks");
      process.stderr.write(`The stored stage ${stage} at ${file} is damaged and is computed again.\n`);
    } else {
      const now: Date = new Date();
      try {
        futimesSync(descriptor, now, now);
      } catch (error) {
        // Never renew a replacement by path on a read-only Windows handle.
        if (!isReadOnlyError(error) && readErrorCode(error) !== "ENOENT") throw error;
      }
      trial?.debit("traversed", bytes.length);
      trial?.checkpoint?.("archive stage decode");
      const reader: Deserializer = new Deserializer(bytes);
      reader.readHeader();
      result = { value: reader.readValue() as O };
    }
  } catch (error) {
    failures.push(error);
  }
  for (const release of [() => closeSync(descriptor), drop])
    try {
      release?.();
    } catch (error) {
      failures.push(error);
    }
  if (failures.length > 1)
    throw new AggregateError(failures, "Stage read failed.", { cause: failures[0] });
  if (failures.length) throw failures[0];
  return result;
}

/** The file takes its name only when it is whole. */
function write(file: string, bytes: Buffer, trial?: IAutoMovieCompilerJobRequest.ITrial): boolean {
  mkdirSync(path.dirname(file), { recursive: true });
  const staged: string = path.join(path.dirname(file), randomUUID());
  try {
    // One after the other, for a result can be too large to hold twice.
    const target: number = openSync(staged, "wx");
    try {
      writeFileSync(target, digest(bytes, trial, file));
      writeFileSync(target, bytes);
    } finally {
      closeSync(target);
    }
    // Publish a populated directory with the same owner grammar as
    // withArchiveTicket. A busy cache costs a future build, never the answer.
    const pending = mkdtempSync(path.join(path.dirname(file), ".stage-"));
    const lock = file + ".lock";
    const ticket = "owner-" + process.pid + "-" + path.basename(pending);
    let acquired = false;
    try {
      writeFileSync(path.join(pending, ticket), "", { flag: "wx" });
      try {
        renameSync(pending, lock);
        acquired = true;
      } catch (error) {
        if (["EEXIST", "ENOTEMPTY", "EPERM", "EACCES"].includes(readErrorCode(error) ?? "")) return false;
        throw error;
      }
    } finally {
      if (!acquired) rmSync(pending, { recursive: true, force: true });
    }
    const failures: unknown[] = [];
    try {
      renameSync(staged, file);
    } catch (error) {
      failures.push(error);
    }
    unlinkSync(path.join(lock, ticket));
    try {
      rmdirSync(lock);
    } catch (error) {
      if (!["ENOENT", "ENOTEMPTY", "EEXIST"].includes(readErrorCode(error) ?? "")) throw error;
    }
    if (failures.length) throw failures[0];
    return true;
  } finally {
    rmSync(staged, { force: true });
  }
}

function digest(
  bytes: Uint8Array,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
  file?: string,
): Buffer {
  trial?.debit("operations", bytes.byteLength);
  trial?.debit("traversed", bytes.byteLength);
  trial?.checkpoint?.("archive stage digest");
  const hash = createHash("sha256");
  if (file) {
    const address = path.basename(file);
    trial?.debit("operations", address.length);
    trial?.debit("traversed", address.length);
    trial?.checkpoint?.("archive stage address");
    hash.update(address);
  }
  return hash.update(bytes).digest();
}

/** Bytes of a SHA-256 digest. */
const DIGEST: number = 32;
