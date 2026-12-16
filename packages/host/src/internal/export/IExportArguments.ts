/** Node option types used before validating the mutually exclusive modes. */
export interface IExportArguments {
  args: string[];
  tokens: true;
  strict: true;
  allowPositionals: false;
  options: Record<"module" | "format" | "out" | "report" | "maximum-bytes", { type: "string" }>
    & Record<"preview" | "strict", { type: "boolean" }>;
}
