import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Numbers of the links of each body on which the places of frames hang, or `null` for a body that
 * a frame reads as a whole, such as one onto which it is laid.
 */
export function linksRead(
  frames: readonly IAutoMovieResolvedFrame[],
): ReadonlyMap<number, readonly number[] | null> {
  const read: Map<number, number[] | null> = new Map();
  let weighs = false;
  const walk = (frame: IAutoMovieResolvedFrame): void => {
    if (frame.type === "derived") {
      weighs ||= frame.rule.type === "mass";
      frame.of.forEach(walk);
      for (const body of frame.bodies) read.set(body, null);
    } else if (frame.type === "fixed" && frame.body !== -1) {
      const links: number[] | null | undefined = read.get(frame.body);
      if (links === undefined) read.set(frame.body, [frame.link]);
      else links?.push(frame.link);
    }
  };
  frames.forEach(walk);
  // Any body may be carried at the time a mass is read. A separate
  // request for its root must not suppress the motion of its children.
  if (weighs) for (const body of read.keys()) read.set(body, null);
  return read;
}
