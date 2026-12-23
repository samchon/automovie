import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionSource,
  IAutoMovieImportedNodeBoneMapping,
  IAutoMovieMotionImport,
} from "@automovie/interface";

import { admitMotionConversion } from "./admitMotionConversion";
import { digestContent } from "./digestContent";

/**
 * Check a selection's pinned file against the bytes read and prepare the record of
 * its conversion.
 *
 * The digest comes from the bytes themselves, so a file changed after it was
 * pinned is refused here. The key digests what the reader returned, the choices
 * and the converted motion. A change of the reader or the conversion that alters
 * any of them alters the key by itself, and any other change leaves it.
 *
 * @returns The record of a skeleton and motion once they are converted.
 * @throws When the pinned file is not the one read or its conversion record is
 *   incomplete.
 */
export function recordImportedMotion(
  selection: IAutoMovieMotionImport.ISelection,
): (
  result: Pick<IAutoMovieMotionImport.IPrepared, "source" | "motion">,
) => IAutoMovieMotionImport.IReceipt {
  const { take, file, source }: IAutoMovieMotionImport.ISelection = selection;
  const reading: IAutoMovieMotionImport.IReading = structuredClone(
    source.reading,
  );
  const mapping: IAutoMovieImportedNodeBoneMapping[] = selection.mapping.map(
    ({ node, bone }: IAutoMovieImportedNodeBoneMapping) => ({ node, bone }),
  );
  if (
    file !== undefined &&
    (file.digest !== reading.digest || file.byteLength !== reading.byteLength)
  )
    throw new Error(
      `Imported motion file "${file.path}" is pinned as ${file.digest} with ${file.byteLength} bytes, but ${reading.digest} with ${reading.byteLength} bytes was read.`,
    );
  const pinned: IAutoMovieExternalMotionSource | null =
    file === undefined ? null : copyFile(file);
  return ({ source: skeleton, motion }): IAutoMovieMotionImport.IReceipt => ({
    key: digestContent({
      nodes: source.nodes,
      take: source.takes.find(({ id }: IAutoMovieClip): boolean => id === take),
      expressions: source.expressions,
      lookAt: source.lookAt,
      mapping,
      skeleton,
      motion,
      tolerance: selection.tolerance,
      sampleRate: selection.sampleRate,
    }),
    reading,
    file: pinned,
    take,
    mapping,
  });
}

function copyFile(
  file: IAutoMovieExternalMotionSource,
): IAutoMovieExternalMotionSource {
  return {
    path: file.path,
    digest: file.digest,
    byteLength: file.byteLength,
    ...(file.conversion === undefined
      ? {}
      : { conversion: admitMotionConversion(file.conversion) }),
  };
}
