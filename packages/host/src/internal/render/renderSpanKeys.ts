import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCaptureSubject } from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { hashBytes } from "../file/hashBytes";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import type { IRenderInputs } from "./IRenderInputs";
import { renderPartition } from "./renderPartition";

/**
 * Bind each tracked span to the same renderer, clock, delivery and asset
 * bytes. Null spans still need the full production identity. Reject a broken
 * partition as a whole because its frame ownership is ambiguous.
 */
export async function renderSpanKeys(
  root: string,
  inputs: IRenderInputs,
  request: readonly unknown[],
  backend: string,
  subject: IAutoMovieCaptureSubject,
): Promise<readonly (string | null)[] | undefined> {
  const schedule = subject.schedule;
  const spans = renderPartition(schedule);
  if (!inputs.environment || !schedule || !spans) return;
  // A file used during construction is part of the environment even when
  // a shot also reads it. Include every file outside the projection too.
  const directory: string = await fs.realpath(root);
  const checked = new Map<string, string | null>();
  async function asset(file: string, supplied?: string): Promise<string | null> {
    const known = checked.get(file);
    if (known !== undefined) return known;
    // Cache refusals too. Many spans may name the same missing file.
    checked.set(file, null);
    if (
      /[\\:]/u.test(file) || file.includes("\0") ||
      file.split("/").some((part) => !part || part === "." || part === "..")
    ) return null;
    const digest = supplied ?? inputs.files.get(file);
    if (digest === undefined || !/^[a-f0-9]{64}$/u.test(digest)) return null;
    const actual = await fs.realpath(path.join(root, file)).catch(() => null);
    const value = actual !== null && isProductionCheckPathWithin(directory, actual) &&
      path.relative(directory, actual).split(path.sep).join("/") === file
      ? digest : null;
    checked.set(file, value);
    return value;
  }

  // The owner can prove an immutable asset has no consumer in this edit.
  // The span list alone cannot prove that, nor rule out a construction read.
  const commonFiles: [string, string][] = [];
  for (const [file, digest] of inputs.files)
    if (!inputs.projectedAssets?.has(file) || await asset(file, digest) === null)
      commonFiles.push([file, digest]);
  const dependencies: ([string, string][] | null)[] = [];
  for (const span of spans) {
    const { identity, files } = span;
    if (span.complete !== true || typeof identity !== "string" ||
        !/^sha256:[a-f0-9]{64}$/u.test(identity) || !Array.isArray(files)) {
      dependencies.push(null);
      continue;
    }
    const assets: [string, string][] = [];
    for (const file of files) {
      if (typeof file !== "string" || (assets.length && assets[assets.length - 1]![0] >= file)) break;
      const digest = await asset(file);
      if (digest === null) break;
      assets.push([file, digest]);
    }
    if (assets.length !== files.length) {
      dependencies.push(null);
      continue;
    }
    dependencies.push(assets);
  }
  const common = hashBytes(AutoMovieCompiler.encode([
    4, inputs.environment, commonFiles, request, backend,
    // The delivered cut is reported from the new subject. Its play clocks
    // are already bound by Film at the frames and nested edges they affect.
    { ...subject, cut: undefined, schedule: undefined }, schedule.rate, schedule.terminal,
  ]));
  const keys = spans.map(({ startFrame, endFrame, identity }, index) =>
    dependencies[index] === null ? null : hashBytes(AutoMovieCompiler.encode([
      common, startFrame, endFrame, identity, dependencies[index],
      schedule.frames.slice(startFrame, endFrame),
    ])),
  );
  return keys.some((key) => key !== null) ? keys : undefined;
}
