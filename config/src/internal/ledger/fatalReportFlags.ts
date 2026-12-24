/** Node options that let a dying worker leave its diagnostic report in `folder`. */
export function fatalReportFlags(folder: string): string[] {
  return [
    "--report-on-fatalerror",
    "--report-exclude-env",
    `--report-directory=${folder}`,
  ];
}
