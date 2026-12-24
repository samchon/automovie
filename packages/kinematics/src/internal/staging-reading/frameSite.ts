import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigSite,
} from "@automovie/interface";

import type { IReading } from "./IReading";

/** The site that a frame came from, or `null` for none. */
export function frameSite(
  { rigs }: Pick<IReading, "rigs">,
  frame: IAutoMovieResolvedFrame,
): IAutoMovieRigSite | null {
  return frame.type === "derived" || frame.site < 0
    ? null
    : rigs[frame.body]!.rig.sites![frame.site]!;
}
