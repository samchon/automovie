import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerBundle } from "../../session";
import { finding } from "../diagnostics";

export async function refresh(
  identity: string,
  build: () => Promise<Uint8Array>,
  previous?: IAutoMovieCompilerBundle,
): Promise<IAutoMovieResult<IAutoMovieCompilerBundle, IAutoMovieCompilerFinding<"storage">, null>> {
  if (previous?.identity === identity)
    return { success: true, value: { identity, compilerDigest: previous.compilerDigest, bytes: null } };
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await build());
  } catch (error) {
    return {
      success: false,
      value: null,
      errors: [
        finding(
          "storage",
          ["bundle"],
          [],
          identity,
          "A readable SDK bundle",
          String(error),
          "Repair the build and retry.",
        ),
      ],
    };
  }
  if (bytes.length === 0)
    return {
      success: false,
      value: null,
      errors: [
        finding(
          "storage",
          ["bundle"],
          [],
          0,
          "A non-empty SDK bundle",
          "The bundle build produced zero bytes.",
          "Repair the build so it emits the compiled bundle and retry.",
        ),
      ],
    };
  const compilerDigest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
    bytes,
  );
  return {
    success: true,
    value: {
      identity,
      compilerDigest,
      bytes: compilerDigest === previous?.compilerDigest ? null : bytes,
    },
  };
}
