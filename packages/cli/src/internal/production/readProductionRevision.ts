import { execFileSync } from "node:child_process";

/** Read the production Git revision and whether its files changed. */
export function readProductionRevision(root: string): string {
  try {
    const lines: string[] = execFileSync(
      "git",
      [
        "-C",
        root,
        "status",
        "--porcelain=v2",
        "--branch",
        "--no-ahead-behind",
        "--",
        ".",
      ],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        windowsHide: true,
      },
    ).split(/\r?\n/u);
    const oidHeader: string = "# branch.oid ";
    const commit: string | undefined = lines
      .find((line: string): boolean => line.startsWith(oidHeader))
      ?.slice(oidHeader.length);
    if (commit === undefined || commit === "(initial)") return "unrecorded";
    return lines.some(
      (line: string): boolean => line !== "" && line[0] !== "#",
    )
      ? `${commit}+changes`
      : commit;
  } catch {
    return "unrecorded";
  }
}
