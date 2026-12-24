import { parseHostOptions } from "../command/parseHostOptions";
import { EXPORT_OPTIONS } from "./EXPORT_OPTIONS";
import type { IExportCommandOptions } from "./IExportCommandOptions";
import { validateExportName } from "./validateExportName";

/** Reject ambiguous options before loading any production code. */
export function readExportCommand(
  args: readonly string[],
): IExportCommandOptions {
  const values: ReadonlyMap<string, readonly string[]> = parseHostOptions(
    "export",
    args,
    EXPORT_OPTIONS,
  );
  const module: string | undefined = values.get("module")?.[0];
  const out: string | undefined = values.get("out")?.[0];
  const report: string | undefined = values.get("report")?.[0];
  const format: string | undefined = values.get("format")?.[0];
  const bytes: string | undefined = values.get("maximum-bytes")?.[0];
  if (module === undefined)
    throw new Error("Select an export module with --module.");
  if (values.has("preview") === (out !== undefined))
    throw new Error("Choose either --preview or --out.");
  if (out !== undefined)
    for (const part of out.split(/[\\/]/u)) validateExportName(part);
  if (report !== undefined) {
    validateExportName(report);
    if (
      values.has("preview") ||
      !/\.json$/iu.test(report) ||
      /^timeline\.json$/iu.test(report)
    )
      throw new Error("Use a nonreserved JSON report filename with --out.");
  }
  if (format !== undefined && format !== "glb" && format !== "gltf")
    throw new Error("Select gltf or glb with --format.");
  if (
    bytes !== undefined &&
    (!/^[1-9][0-9]*$/u.test(bytes) || !Number.isSafeInteger(Number(bytes)))
  )
    throw new Error("Use a positive safe integer for --maximum-bytes.");
  return {
    module,
    format,
    out,
    report,
    strict: values.has("strict"),
    maximum: bytes === undefined ? undefined : Number(bytes),
  };
}
