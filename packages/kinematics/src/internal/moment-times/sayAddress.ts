import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** A statement as a finding names it, with the pass of each cycle around it. */
export function sayAddress({ path, passes }: IAutoMovieStagingAddress): string {
  return `"${path.join("/")}"${passes.length === 0 ? "" : ` in pass ${passes.join(", ")}`}`;
}
