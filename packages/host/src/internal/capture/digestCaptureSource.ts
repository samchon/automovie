import { AutoMovieGeometryText } from "@automovie/geometry";
import { execFile } from "node:child_process";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { hashBytes } from "../file/hashBytes";
import { hashPresentFile } from "../file/hashPresentFile";
import { hashText } from "../file/hashText";
import { readProductionSdkIdentity } from "../production/imports/readProductionSdkIdentity";
import type { IDigestCaptureSourceProps } from "./IDigestCaptureSourceProps";
import { hashCaptureFiles } from "./hashCaptureFiles";

/**
 * The source digest of a drawn capture's resume identity: what the draw reads
 * that neither the plan nor the revision proves.
 *
 * The revision names the production's commit, and only `+changes` when the
 * tree differs from it, so the digest adds the bytes of every file that
 * differs: tracked files changed against the commit, staged or not, and
 * untracked files git does not ignore, each hashed as it is now, or null when
 * deleted. It also adds the module path, the props file's text and the
 * backend with its Chromium version, which no file in the tree states.
 *
 * Git ignores `node_modules`, and a linked SDK rebuilt in place changes no
 * lockfile. Include the resolved SDK fingerprint so a shared chunk or linked
 * source change invalidates the earlier stills.
 *
 * Outside a git checkout, or without git, nothing proves the source, so it
 * returns null.
 */
export async function digestCaptureSource(
  props: IDigestCaptureSourceProps,
): Promise<string | null> {
  const { root }: IDigestCaptureSourceProps = props;
  let changed: string[];
  try {
    const [diffFiles, otherFiles]: readonly [string[], string[]] =
      await Promise.all([
        git(root, [
          "diff",
          "--name-only",
          "--relative",
          "-z",
          "HEAD",
          "--",
          ".",
        ]),
        git(root, ["ls-files", "-z", "--others", "--exclude-standard"]),
      ]);
    changed = [...new Set([...diffFiles, ...otherFiles])].sort(
      AutoMovieGeometryText.compareCodeUnits,
    );
  } catch {
    return null;
  }
  const file: string | null = props.props === null ? null : path.resolve(root, props.props);
  const bytes: Buffer | null = file === null ? null : props.propsBytes ?? await fs.readFile(file);
  const files: [string, string | null][] = await hashCaptureFiles(
    changed,
    (name) => bytes !== null && path.resolve(root, name) === file
      ? Promise.resolve(hashBytes(bytes))
      : hashPresentFile(path.join(root, name)),
  );
  return hashText(
    JSON.stringify([
      path
        .relative(root, path.resolve(root, props.module))
        .split(path.sep)
        .join("/"),
      bytes?.toString("utf8") ?? null,
      props.backend,
      files,
      await (props.sdkIdentity?.() ?? readProductionSdkIdentity(root, "process")),
    ]),
  );
}

/** The paths git prints, NUL-separated and relative to `root`. */
function git(root: string, args: string[]): Promise<string[]> {
  return new Promise<string[]>((resolve, reject): void => {
    execFile(
      "git",
      ["-C", root, ...args],
      {
        encoding: "utf8",
        maxBuffer: Number.POSITIVE_INFINITY,
        windowsHide: true,
      },
      (error: Error | null, stdout: string): void => {
        if (error !== null) reject(error);
        else
          resolve(
            stdout
              .split("\0")
              .filter((name: string): boolean => name !== ""),
          );
      },
    );
  });
}
