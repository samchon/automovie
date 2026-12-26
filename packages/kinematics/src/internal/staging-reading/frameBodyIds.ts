import type { IAutoMovieFrameReference } from "@automovie/interface";

/** The ids of the bodies that a declared frame moves with. */
export function frameBodyIds(
  frame: IAutoMovieFrameReference,
): readonly string[] {
  switch (frame.type) {
    case "world":
      return [];
    case "body":
      return [frame.body];
    case "mass":
      return frame.bodies;
    case "carried":
      return [
        ...frameBodyIds(frame.frame),
        ...frameBodyIds(frame.from),
        ...frameBodyIds(frame.to),
      ];
    case "aligned":
      return [
        ...frameBodyIds(frame.place),
        ...frameBodyIds(frame.attitude),
      ];
    case "between":
      return frame.members.flatMap((member): readonly string[] =>
        frameBodyIds(member.frame),
      );
    case "offset":
    case "projected":
      return frameBodyIds(frame.from);
    case "aimed":
      return [...frameBodyIds(frame.from), ...frameBodyIds(frame.toward)];
    case "held":
    case "delayed":
    case "base":
      return frameBodyIds(frame.frame);
  }
}
