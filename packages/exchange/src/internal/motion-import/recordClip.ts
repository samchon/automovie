import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionSource,
  IAutoMovieMotionImport,
} from "@automovie/interface";

import { copyMotionFile } from "./copyMotionFile";
import { digestContent } from "./digestContent";

/**
 * Record from which file and take a clip comes, and compare the pinned file with the
 * bytes that were read.
 *
 * The digest of the reading comes from the bytes themselves, so a file that changed
 * after it was pinned is told here. The key digests the links and tracks. A change of a
 * reader that alters any of them alters the key by itself, and any other change leaves
 * it. How a rig is fitted is no part of it.
 *
 * @param findings Gets each difference. The take is that of the bytes at hand.
 */
export function recordClip(
  { source: { reading }, file, take }: IAutoMovieMotionImport.ISelection,
  clip: IAutoMovieClip,
  links: readonly IAutoMovieMotionImport.ILink[],
  findings: IAutoMovieMotionImport.IFinding[],
): IAutoMovieMotionImport.IReceipt {
  if (
    file !== undefined &&
    (file.digest !== reading.digest ||
    file.byteLength !== reading.byteLength)
  )
    findings.push({
      path: "file",
      reason: `The file ${file.path} is pinned as ${file.digest} with ${file.byteLength} bytes, and ${reading.digest} with ${reading.byteLength} bytes was read. The take is that of the bytes read.`,
    });
  const pinned: IAutoMovieExternalMotionSource | null = file === undefined
    ? null
    : copyMotionFile(file, "file", findings);
  return {
    key: digestContent({ links, take: { ...clip, name: null } }),
    reading: structuredClone(reading),
    file: pinned,
    take,
  };
}
