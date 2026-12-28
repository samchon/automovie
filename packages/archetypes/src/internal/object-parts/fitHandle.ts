import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";

import type { IObjectPart } from "./IObjectPart";

/**
 * The handle of a tool: the tool's own one, or the part that its author supplies.
 *
 * Every tool mounts a supplied handle the same way. Its port `base` comes to the place where
 * the handle meets the head, `+Y` from the head along the handle and `+X` to the tool's own
 * side, and it brings every site that the tool's own handle has.
 *
 * @param handle The supplied part, if any.
 * @param socket Where the handle meets the head, its `+Y` away from the head.
 * @param own The pieces and sites of the tool's own handle.
 */
export function fitHandle(
  handle: IAutoMoviePart | IAutoMoviePartUse | undefined,
  socket: IObjectPart.IPlaced,
  own: Required<Pick<IObjectPart, "pieces" | "sites">>,
): Required<Pick<IObjectPart, "pieces" | "components" | "sites">> {
  if (handle === undefined) return { ...own, components: {} };
  return {
    pieces: {},
    components: {
      handle: {
        part: handle,
        ...socket,
        sites: Object.fromEntries(Object.keys(own.sites).map((name) => [name, name])),
      },
    },
    sites: {},
  };
}
