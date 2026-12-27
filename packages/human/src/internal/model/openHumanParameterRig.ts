import type { IAutoMovieCompilerStorage } from "@automovie/interface";

/**
 * Read the generation before calibration, even for a forced replacement.
 * Only the observed generation can be replaced. A competing writer keeps
 * its own entry and an I/O failure rejects the operation.
 */
export async function openHumanParameterRig(
  storage: IAutoMovieCompilerStorage,
  address: string,
  replace = false,
): Promise<{
  stored: IAutoMovieCompilerStorage.IStored | null;
  publish: (bytes: Uint8Array) => Promise<boolean>;
}> {
  const entry = await storage.read(address);
  const expected = entry?.generation ?? null;
  return {
    stored: replace ? null : entry,
    publish: (bytes) => storage.store({ address, expected, bytes }),
  };
}
