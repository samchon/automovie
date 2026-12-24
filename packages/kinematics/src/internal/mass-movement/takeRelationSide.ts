import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IHeldFrame } from "./IHeldFrame";
import type { IRelationSide } from "./IRelationSide";
import { holdFrame } from "./holdFrame";

const LINKED: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Tell which bodies place one side of a relation, and in which link it is rigid if in one. */
export function takeRelationSide(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): IAutoMovieStagingResult<IRelationSide> {
  let base: IAutoMovieResolvedFrame = frame;
  while (base.type === "derived" && base.rule.type === "offset")
    base = base.of[0]!;
  const bodies: readonly number[] = [...new Set(listOwners(frame))];
  if (base.type !== "fixed")
    return { success: true, value: { frame, bodies, slides: true, body: bodies[0] ?? -1, link: -1, site: -1, place: LINKED, at: LINKED } };
  const held: IAutoMovieStagingResult<IHeldFrame> = holdFrame(
    staging,
    frame,
    base,
  );
  return held.success
    ? { success: true, value: { ...held.value, frame, bodies, slides: false } }
    : held;
}

/** Bodies that place a frame at its own second, so none for one that is read at another one. */
function listOwners(frame: IAutoMovieResolvedFrame): readonly number[] {
  if (frame.type !== "derived") return frame.body >= 0 ? [frame.body] : [];
  return frame.rule.type === "held" || frame.rule.type === "delayed"
    ? []
    : [...frame.of.flatMap(listOwners), ...frame.bodies];
}
