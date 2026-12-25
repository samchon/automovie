import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Whether a frame follows a way that was gone before, so that nothing moves it now.
 *
 * A mean does when all that counts in it does. Any other frame that is made from others goes
 * with the first of them.
 */
export function trailsFrame(frame: IAutoMovieResolvedFrame): boolean {
  if (frame.type !== "derived") return false;
  const { rule, of } = frame;
  switch (rule.type) {
    case "delayed":
      return true;
    case "base":
    case "held":
    case "mass":
      return false;
    case "carried":
    case "aligned":
      return of.every(trailsFrame);
    case "between":
      return of.every(
        (one, index) => rule.members[index]!.weight === 0 || trailsFrame(one),
      );
    case "aimed":
    case "offset":
    case "projected":
      return trailsFrame(of[0]!);
  }
}
