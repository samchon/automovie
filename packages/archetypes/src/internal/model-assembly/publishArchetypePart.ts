import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { skinnedArchetypePart } from "./skinnedArchetypePart";

/**
 * Give a public part its own placement. A moved rigid part already owns its
 * frame. A part skin remains at one immutable bind frame while its joints move.
 *
 * @param part The freshly posed part or a stationary rest part.
 * @param rest The corresponding rest part in the producer's order.
 * @returns A part retaining its admitted geometry and no mutable rest frame.
 */
export function publishArchetypePart(
  part: IAutoMovieModelPart,
  rest: IAutoMovieModelPart | undefined,
): IAutoMovieModelPart {
  const frame: IAutoMovieTransform | null = part.transform;
  if (frame === null) return { ...part };
  if (!skinnedArchetypePart(part)) {
    if (part !== rest && frame !== rest?.transform) return part;
    return { ...part, transform: AutoMovieArchetypeFrame.copy(frame) };
  }
  if (
    Object.isFrozen(frame) &&
    Object.isFrozen(frame.translation) &&
    Object.isFrozen(frame.rotation) &&
    Object.isFrozen(frame.scale)
  )
    return { ...part };
  return {
    ...part,
    transform: Object.freeze({
      translation: Object.freeze({ ...frame.translation }),
      rotation: Object.freeze({ ...frame.rotation }),
      scale: Object.freeze({ ...frame.scale }),
    }),
  };
}
