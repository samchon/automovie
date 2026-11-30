import { execFileSync } from "node:child_process";

/*
 * The source revision a capture records: the production's git commit, with
 * `+changes` when its working tree differs from that commit, or `unrecorded`
 * when the folder is not in a git checkout or git is not installed.
 */
export function readRevisionImplementation(root: string): string {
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
    return lines.some((line: string): boolean => line !== "" && line[0] !== "#")
      ? `${commit}+changes`
      : commit;
  } catch {
    return "unrecorded";
  }
}
