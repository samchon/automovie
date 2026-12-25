import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** An address as one text: its ids joined with `/`, then `#` and its passes joined with `.`. */
export function addressText(address: IAutoMovieStagingAddress): string {
  return address.path.join("/") +
    (address.passes.length ? `#${address.passes.join(".")}` : "");
}
