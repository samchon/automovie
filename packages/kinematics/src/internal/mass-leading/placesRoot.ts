import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { ownersOfFrame } from "../frame-owners/ownersOfFrame";

/** Whether a wish asks for a translation of the root of a body relative to a frame that does not go with it. */
export function placesRoot(
  { statement, frames }: IAutoMovieResolvedStatement,
  body: number,
): boolean {
  if (statement.type !== "goal" || statement.aim.type !== "frame") return false;
  const own = frames[1]!;
  const { hold } = statement.aim;
  return own.type === "fixed" && own.body === body && own.link === 0 &&
    !ownersOfFrame(frames[0]!).includes(body) &&
    !(hold?.x?.type === "open" &&
      hold.y?.type === "open" &&
      hold.z?.type === "open");
}
