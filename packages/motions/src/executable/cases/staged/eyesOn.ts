import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { onPart } from "../../../internal/test/staging/onPart";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/**
 * Both eyes of a person turn to a place and stay on it. The eyes alone turn for it, so a head
 * that shall follow is an act of its own.
 *
 * @returns Two acts, `<id>Left` and `<id>Right`.
 */
export function eyesOn(props: { readonly person: string } & Omit<AutoMovieMotionReach.ILook, "frame" | "axis" | "within" | "by">): readonly IAutoMovieStagingGroup[] {
  const { person, id, ...look } = props;
  return (["Left", "Right"] as const).map((side): IAutoMovieStagingGroup => {
    const eye: string = side === "Left" ? "leftEye" : "rightEye";
    return AutoMovieMotionReach.look({
      ...look, id: `${id}${side}`, frame: onPart(person, eye), axis: { x: 0, y: 0, z: 1 }, within: 1,
      by: ["twist", "flexion"].map((axis) => ({ body: person, of: eye, axis })),
    });
  });
}
