import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowSocketSelection,
} from "@automovie/interface";

/**
 * The tagged socket of a planted contact. A sole name is the named shorthand
 * and an ankle-local vector predates the tag; the vector declares no tag, so
 * the tag's absence marks it.
 */
export function contactWindowSocket(
  socket: IAutoMovieMotionHumanContactWindow.Socket | undefined,
): IAutoMovieMotionHumanContactWindowSocketSelection | undefined {
  if (socket === undefined) return undefined;
  if (typeof socket === "string") return { type: "named", name: socket };
  if (socket.type !== undefined) return socket;
  return { type: "point", point: socket };
}
