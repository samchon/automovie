import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** An address as one text, for whoever finds the same occurrence in another reading. */
export function addressKey(address: IAutoMovieStagingAddress | null): string {
  return JSON.stringify(
    address === null ? null : [address.path, address.passes],
  );
}
