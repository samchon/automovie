import { AutoMovieGeometryCanonicalJson, AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieExternalMotionSource,
  IAutoMovieImportedNodeBoneMapping,
  IAutoMovieMotionImport,
} from "@automovie/interface";

import { IMPORTED_MOTION_VERSION } from "./IMPORTED_MOTION_VERSION";
import { admitMotionConversion } from "./admitMotionConversion";

/**
 * Check a selection's pinned file against the bytes read and record what decides
 * the converted motion.
 *
 * The digest comes from the bytes themselves, so a file changed after it was
 * pinned is refused here.
 *
 * @throws When the pinned file is not the one read or its conversion record is
 *   incomplete.
 */
export function recordImportedMotion(
  selection: IAutoMovieMotionImport.ISelection,
): IAutoMovieMotionImport.IReceipt {
  const { take, file }: IAutoMovieMotionImport.ISelection = selection;
  const reading: IAutoMovieMotionImport.IReading = structuredClone(
    selection.source.reading,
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
  return {
    key: AutoMovieGeometryPicture.digestAutoMovieBytes(
      Uint8Array.from(
        AutoMovieGeometryPicture.utf8Bytes(
          AutoMovieGeometryCanonicalJson.canonicalize({
            version: IMPORTED_MOTION_VERSION,
            reading,
            take,
            mapping,
            skeleton: selection.skeleton,
            motionId: selection.motionId,
            tolerance: selection.tolerance ?? null,
            sampleRate: selection.sampleRate ?? null,
          }),
        ),
      ),
    ),
    reading,
    file: file === undefined ? null : copyFile(file),
    take,
    mapping,
  };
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
