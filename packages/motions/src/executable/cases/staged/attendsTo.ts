import type { IAutoMovieFrameReference } from "@automovie/interface";

import { onPart } from "../../../internal/test/staging/onPart";
import type { AutoMovieMotionSocial } from "../../../templates/interaction/social/AutoMovieMotionSocial";

/**
 * What of a person points at a place: the head until the eyes reach it with ease, and both eyes.
 *
 * It is for an act that takes looks as parts. `eyesOn` is the same for the eyes as acts of their own.
 */
export function attendsTo(person: string, toward: IAutoMovieFrameReference): readonly [head: AutoMovieMotionSocial.IAttends, ...eyes: AutoMovieMotionSocial.IAttends[]] {
  const by = (links: readonly string[]) => links.flatMap((of) => ["twist", "flexion"].map((axis) => ({ body: person, of, axis })));
  const looks = { axis: { x: 0, y: 0, z: 1 }, toward } as const;
  return [
    { ...looks, frame: onPart(person, "head"), within: 15, by: by(["neck", "head"]) },
    ...["leftEye", "rightEye"].map((eye) => ({ ...looks, frame: onPart(person, eye), within: 1, by: by([eye]) })),
  ];
}
