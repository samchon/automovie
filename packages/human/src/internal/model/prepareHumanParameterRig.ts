import type {
  IAutoMovieCompilerStorage,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanParameterRig } from "./IHumanParameterRig";
import type { IPrepareHumanParameterRigRequest } from "./IPrepareHumanParameterRigRequest";
import type { IPrepareHumanParameterRigResult } from "./IPrepareHumanParameterRigResult";
import { decodeHumanParameterRig } from "./decodeHumanParameterRig";
import { encodeHumanParameterRig } from "./encodeHumanParameterRig";
import type { humanFinding } from "./humanFinding";
import { humanParameterRig } from "./humanParameterRig";
import { humanParameterRigAddress } from "./humanParameterRigAddress";
import { placeHumanRig } from "./placeHumanRig";

/**
 * Hydrate a calibrated Human parameter rig from durable compiler storage or
 * build, encode and store it on cache miss.
 *
 * Uses a provenance-only trust model: version, SDK identity, the digest of the
 * placed joints and structural validation admit stored bytes without re-running
 * `humanParameterRig`.
 */
export async function prepareHumanParameterRig(
  request: IPrepareHumanParameterRigRequest,
): Promise<
  IAutoMovieResult<
    IPrepareHumanParameterRigResult,
    ReturnType<typeof humanFinding>,
    null
  >
> {
  const { storage, input, sdkIdentity, digest, replace }: IPrepareHumanParameterRigRequest =
    request;
  const placed: ReturnType<typeof placeHumanRig> = placeHumanRig(input);
  if (!placed.success) return placed;
  const inputDigest: string = digest(placed.value);
  const address: string = humanParameterRigAddress(
    inputDigest,
    sdkIdentity,
    digest,
  );
  let stored: IAutoMovieCompilerStorage.IStored | null = null;
  if (replace !== true) {
    stored = await storage.read(address);
    if (stored !== null) {
      const restored: IHumanParameterRig | null = decodeHumanParameterRig(
        stored.bytes,
        inputDigest,
        sdkIdentity,
      );
      if (restored !== null) {
        return {
          success: true,
          value: {
            type: "restored",
            address,
            inputDigest,
            size: stored.size,
            rig: restored,
          },
        };
      }
    }
  }
  const built: ReturnType<typeof humanParameterRig> =
    humanParameterRig(placed.value);
  if (!built.success) return built;
  const bytes: Uint8Array<ArrayBuffer> = encodeHumanParameterRig(
    built.value,
    inputDigest,
    sdkIdentity,
  );
  await storage.store({
    address,
    expected: stored?.generation ?? null,
    bytes,
  });
  return {
    success: true,
    value: {
      type: "rebuilt",
      address,
      inputDigest,
      size: bytes.byteLength,
      rig: built.value,
    },
  };
}
