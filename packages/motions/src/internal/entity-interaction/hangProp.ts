import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSheath,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../reference-frames/ZERO";

/**
 * A carrier's worn frame on its wearer's hips, from the wearer's own body: a
 * scabbard or a sheath hangs on the belt at the hip's surface, so a fixed
 * offset from the hips bone lays it in a broad pelvis and off a narrow one
 * (m2's sheath mouth stood 61 mm off its pelvis where f1's stood 74 mm, and
 * the hand on m2's knife lay 18.9 mm in its hips). The mouth goes on the
 * belt line, out to the side turned ahead, beyond the pelvis's colliders by
 * the room, their support distance in that direction read exactly; the
 * carrier keeps its turn, so its origin lies where the turned mouth puts it.
 * Parameter body: The wearer's body.
 * Parameter hang: The hip, the belt line, the direction, the room, the
 * carrier's mouth and its turn.
 * Returns: The carrier's frame in the hips' posed frame, as
 * `IAutoMovieMotionHumanProp.worn` takes it.
 */
export function hangProp(
  body: Pick<IAutoMovieMotionHumanBody, "profile">,
  hang: IAutoMovieMotionHumanSheath.IHang,
): IAutoMovieRigidTransform {
  const turn: number = (hang.ahead * Math.PI) / 180;
  const direction: IAutoMovieVector3 = {
    x: (hang.side === "left" ? 1 : -1) * Math.cos(turn),
    y: 0,
    z: Math.sin(turn),
  };
  const hips: IAutoMoviePhysicalSegment = body.profile.segments.find(
    (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === "hips",
  )!;
  // The hips' colliders in the bone's posed frame: their rest turn on it.
  let surface: number = -Infinity;
  for (const shape of hips.shapes)
    surface = Math.max(
      surface,
      AutoMovieEnginePhysics.preparePhysicalShapeSpan(shape)(
        { position: ZERO, rotation: hips.neutral.rotation },
        direction,
      )[1],
    );
  const mouth: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(direction, surface + hang.room),
    { x: 0, y: hang.height, z: 0 },
  );
  return {
    position: AutoMovieEngineVector3.subtract(
      mouth,
      AutoMovieEngineQuaternion.rotateVector(hang.rotation, hang.mouth),
    ),
    rotation: hang.rotation,
  };
}
