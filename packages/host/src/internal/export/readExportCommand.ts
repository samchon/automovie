import { parseArgs } from "node:util";

import type { IExportArguments } from "./IExportArguments";
import type { IExportCommandOptions } from "./IExportCommandOptions";
import { validateExportName } from "./validateExportName";

/** Reject ambiguous options before loading any production code. */
export function readExportCommand(
  args: readonly string[],
): IExportCommandOptions {
  const { tokens, values }: ReturnType<typeof parseArgs<IExportArguments>> = parseArgs<IExportArguments>(
    {
      args: [...args],
      tokens: true,
      strict: true,
      allowPositionals: false,
      options: {
        module: { type: "string" },
        format: { type: "string" },
        out: { type: "string" },
        preview: { type: "boolean" },
        strict: { type: "boolean" },
        report: { type: "string" },
        "maximum-bytes": { type: "string" },
      },
    },
  );
  const names: Set<string> = new Set();
  for (const token of tokens) {
    if (token.kind !== "option" || names.has(token.name))
      throw new Error("Use each export option once.");
    names.add(token.name);
  }
  if (!values.module?.trim())
    throw new Error("Select an export module with --module.");
  if (Boolean(values.preview) === (values.out !== undefined))
    throw new Error("Choose either --preview or --out.");
  if (values.out !== undefined)
    for (const part of values.out.split(/[\\/]/u)) validateExportName(part);
  if (values.report !== undefined) {
    validateExportName(values.report);
    if (
      values.preview ||
      !/\.json$/iu.test(values.report) ||
      /^timeline\.json$/iu.test(values.report)
    )
      throw new Error("Use a nonreserved JSON report filename with --out.");
  }
  if (
    values.format !== undefined &&
    values.format !== "glb" &&
    values.format !== "gltf"
  )
    throw new Error("Select gltf or glb with --format.");
  const bytes: string | undefined = values["maximum-bytes"];
  if (
    bytes !== undefined &&
    (!/^[1-9][0-9]*$/u.test(bytes) ||
    !Number.isSafeInteger(Number(bytes)))
  )
    throw new Error("Use a positive safe integer for --maximum-bytes.");
  return {
    module: values.module,
    format: values.format,
    out: values.out,
    report: values.report,
    strict: values.strict === true,
    maximum: bytes === undefined ? undefined : Number(bytes),
  };
}
