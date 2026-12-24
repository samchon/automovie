import * as fs from "node:fs/promises";
import * as path from "node:path";

import { isDeliveryRatio } from "../delivery/isDeliveryRatio";
import { readErrorCode } from "../file/readErrorCode";
import { record } from "../review/record";
import type { IRenderReportReading } from "./IRenderReportReading";
import { RENDER_REPORT_FORMAT } from "./RENDER_REPORT_FORMAT";

/**
 * Read the report a render left beside its film, with every field another
 * command uses checked. A report without a `format` was written before the
 * number and has the first form.
 *
 * @param file The report's path.
 * @param label The report as a refusal names it.
 */
export async function readRenderReport(
  file: string,
  label: string,
): Promise<IRenderReportReading> {
  let text: string;
  try {
    text = await fs.readFile(file, "utf8");
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return {
      success: false,
      type: "missing",
      reason: `${label} does not exist`,
    };
  }
  let report: unknown;
  try {
    report = JSON.parse(text);
  } catch {
    report = undefined;
  }
  if (!record(report))
    return {
      success: false,
      type: "damaged",
      reason: `${label} is not a JSON object`,
    };
  const format: unknown = report.format ?? 1;
  if (format !== RENDER_REPORT_FORMAT)
    return {
      success: false,
      type: "other-format",
      reason: `${label} has format ${JSON.stringify(format)}, and this version reads ${RENDER_REPORT_FORMAT}`,
    };
  for (const [field, admits] of FIELDS)
    if (!admits(report[field], report.status === "published"))
      return {
        success: false,
        type: "damaged",
        reason: `${label} is damaged at ${field}`,
      };
  return {
    success: true,
    report: {
      ...(report as unknown as IRenderReportReading.IReport),
      output: (report.output ?? report.video) as string | null,
    },
  };
}

type Admits = (value: unknown, published: boolean) => boolean;

/** The fields in the order they are checked. */
const FIELDS: readonly (readonly [
  field: keyof IRenderReportReading.IReport,
  admits: Admits,
])[] = [
  ["status", (value) => ["published", "blocked", "failed"].some((status) => status === value)],
  ["subject", (value, published) => isText(value) || (!published && value === null)],
  ["revision", (value) => typeof value === "string"],
  ["output", (value) => value === undefined || isFileName(value)],
  ["video", (value, published) => isFileName(value) || (!published && value === null)],
  ["source", (value, published) =>
    (record(value) && isText(value.file) && isDigest(value.sha256)) ||
    (!published && value === null)],
  ["frames", (value) =>
    Array.isArray(value) &&
    value.every(
      (frame: unknown): boolean =>
        record(frame) &&
        isCount(frame.index) &&
        typeof frame.seconds === "number" &&
        frame.seconds >= 0 &&
        typeof frame.hash === "string",
    )],
  ["delivery", (value) =>
    value === null ||
    (record(value) &&
      record(value.source) &&
      typeof value.source.sha256 === "string" &&
      record(value.expected) &&
      isCount(value.expected.frameCount) &&
      isDeliveryRatio(value.expected.frameRate) &&
      record(value.streams) &&
      isStream(value.streams.video))],
  ["cut", (value) => value === undefined || Array.isArray(value)],
  ["findings", (value) =>
    value === undefined || (Array.isArray(value) && value.every(isText))],
  ["failure", (value) =>
    value === undefined || (record(value) && typeof value.message === "string")],
];

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/** A name beside the report, never a path to somewhere else. */
function isFileName(value: unknown): value is string {
  return (
    isText(value) &&
    value === path.basename(value) &&
    value !== "." &&
    value !== ".."
  );
}

function isDigest(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** A decoded stream with its clock, or one that was not decoded. */
function isStream(value: unknown): boolean {
  return (
    record(value) &&
    (value.success === false ||
      (value.success === true &&
        typeof value.continuous === "boolean" &&
        isTimestamp(value.start) &&
        isTimestamp(value.end)))
  );
}

function isTimestamp(value: unknown): boolean {
  return (
    record(value) &&
    Number.isSafeInteger(value.ticks) &&
    isDeliveryRatio(value.timeBase)
  );
}
