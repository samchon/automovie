import type { IAutoMovieCaptureSubject } from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { hashText } from "../file/hashText";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import type { IRenderInputs } from "./IRenderInputs";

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
  if (inputs.environment === null || !schedule || !Array.isArray(schedule.frameDependencies)) return;
  const common = hashText(JSON.stringify([
    2, inputs.environment, request, backend, subject.name, subject.width,
    subject.height, subject.fps, subject.durationSeconds, schedule.rate,
    subject.delivery, subject.sound, subject.passes, subject.labelFont,
  ]));
  const directory: string = await fs.realpath(root);
  const checked = new Map<string, string | null>();
  async function asset(file: string): Promise<string | null> {
    const known = checked.get(file);
    if (known !== undefined) return known;
    // Cache refusals too. Many spans may name the same missing file.
    checked.set(file, null);
    if (
      /[\\:]/u.test(file) ||
      file.split("/").some((part) => !part || part === "." || part === "..")
    ) return null;
    const digest = inputs.files.get(file);
    if (digest === undefined || !/^[a-f0-9]{64}$/u.test(digest)) return null;
    const actual = await fs.realpath(path.join(root, file)).catch(() => null);
    const value = actual !== null && isProductionCheckPathWithin(directory, actual)
      ? digest : null;
    checked.set(file, value);
    return value;
  }

  const keys: (string | null)[] = [];
  let cursor = 0;
  for (const span of schedule.frameDependencies) {
    if (!span || span.startFrame !== cursor ||
        !Number.isSafeInteger(span.endFrame) ||
        span.endFrame <= cursor || span.endFrame > schedule.frames.length) return;
    const { startFrame, endFrame, identity, files } = span;
    cursor = endFrame;
    if (span.complete !== true || typeof identity !== "string" ||
        !/^sha256:[a-f0-9]{64}$/u.test(identity) || !Array.isArray(files)) {
      keys.push(null);
      continue;
    }
    const assets: [string, string][] = [];
    for (const file of files) {
      if (typeof file !== "string") break;
      const digest = await asset(file);
      if (digest === null) break;
      assets.push([file, digest]);
    }
    keys.push(assets.length === files.length
      ? hashText(JSON.stringify([common, startFrame, endFrame, identity, assets]))
      : null);
  }
  return cursor === schedule.frames.length && keys.some((key) => key !== null)
    ? keys : undefined;
}
