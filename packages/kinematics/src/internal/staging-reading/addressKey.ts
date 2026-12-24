import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** The text that one occurrence alone has. */
export function addressKey({ path, passes }: IAutoMovieStagingAddress): string {
  return JSON.stringify([path, passes]);
}
