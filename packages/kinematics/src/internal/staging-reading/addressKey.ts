import type { IAutoMovieStagingAddress } from "@automovie/interface";

/**
 * The text that one occurrence alone has, for whoever finds it in another reading too.
 * `null` is the text of a statement that has no address.
 */
export function addressKey(address: IAutoMovieStagingAddress | null): string {
  return address === null
    ? "null"
    : JSON.stringify([address.path, address.passes]);
}
