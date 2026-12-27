import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { ICameraSample } from "./ICameraSample";
import type { IKeySegment } from "./IKeySegment";
import { axialDepth } from "./axialDepth";
import { focusMarks } from "./focusMarks";
import type { frameInputs } from "./frameInputs";
import { prepareKeyTrack } from "./prepareKeyTrack";
import { targetPoint } from "./targetPoint";

/**
 * Bind the focus of a shot. A read is null where a mark cannot be placed, and
 * the preparation is null where the keys do not increase in time.
 */
export function prepareFocus(
  focus: IBinding["shot"]["focus"],
  inputs: ReturnType<typeof frameInputs>,
): ((
  sample: ICameraSample,
  camera: IAutoMovieResolvedCamera,
  second: number,
) => IFocusRead | null) | null {
  const marks: ReturnType<typeof focusMarks> = focusMarks(focus);
  const track: ReturnType<typeof prepareKeyTrack> = focus.type === "keys"
    ? prepareKeyTrack(focus.keys)
    : null;
  if (focus.type === "keys" && !track) return null;
  return (sample, camera, second) => {
    function mark(index: number): IFocusRead | null {
      const goal: typeof marks[number] = marks[index]!;
      if (goal.type === "distance") return { depth: goal.metres, point: null };
      const point: IAutoMovieVector3 | null = targetPoint(inputs, sample, goal);
      return point && { depth: axialDepth(camera, point), point };
    }
    const { from, to, share }: IKeySegment = track
      ? track(second, sample.side)
      : { from: 0, to: 0, share: 0 };
    const near: IFocusRead | null = mark(from);
    if (from === to || !near) return near;
    const far: IFocusRead | null = mark(to);
    if (!far) return null;
    if (focus.type === "keys" && focus.blend === "lens") {
      if (near.depth <= 0 || far.depth <= 0) return null;
      const depth: number =
        share === 0
          ? near.depth
          : share === 1
            ? far.depth
            : 1 / ((1 - share) / near.depth + share / far.depth);
      // The reciprocal of a tiny depth, or of a tiny sum, can overflow.
      return depth > 0 && depth < Infinity ? { depth, point: null } : null;
    }
    return {
      depth: near.depth + (far.depth - near.depth) * share,
      point: null,
    };
  };
}

/** Depth in metres, and the world point when one mark alone gives it. */
interface IFocusRead {
  readonly depth: number;
  readonly point: IAutoMovieVector3 | null;
}
