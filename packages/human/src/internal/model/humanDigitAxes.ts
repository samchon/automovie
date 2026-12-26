import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import { HUMAN_FINGER_FORMS } from "../profile-loft/limb/HUMAN_FINGER_FORMS";
import { HUMAN_PHALANGES } from "./HUMAN_PHALANGES";
import type { IHumanDigitBone } from "./IHumanDigitBone";

/**
 * Read the clinical axes of the fingers and thumbs from the way their bones point.
 *
 * The shared table gives every digit the axes of the hand. A digit that spreads from
 * the middle one would then bend across its own length, and a thumb would bend with
 * the fingers. Here a digit twists along its bone and flexes about the hinge square
 * to it. The fingers' hinges and that of the thumb's root are level in the T-pose. The
 * two outer thumb joints turn with the back of the thumb, whose roll is an estimate.
 *
 * The outer thumb joints were measured to flex about axes 101 +/- 6 and 83 +/- 4
 * degrees from the bone. These tilts stay out, because a joint's axes must be square.
 *
 * The senses are those of the table, so one clinical value means the same motion on
 * both sides. A digit whose bone has no length, or stands upright, has no entry.
 *
 * @param bones Bones of the T-pose, whose own frames stand upright.
 * @reference Santos and Valero-Cuevas 2006, "Reported anatomical variability naturally
 *   leads to multimodal distributions of Denavit-Hartenberg parameters for the human
 *   thumb", IEEE Transactions on Biomedical Engineering 53(2), Table I.
 */
export function humanDigitAxes(
  bones: readonly IHumanDigitBone[],
): ReadonlyMap<string, IHumanJointAxes> {
  const digits: readonly IHumanDigitBone[] = bones.filter(({ bone }) =>
    HUMAN_PHALANGES.has(bone),
  );
  const next: ReadonlyMap<string | null, IAutoMovieVector3> = new Map(
    digits.map(({ parent, rest }) => [parent, rest.translation]),
  );
  const result: Map<string, IHumanJointAxes> = new Map();
  for (const { bone, rest, anatomicalToRest } of digits) {
    const { side, spread, rolled, last } = HUMAN_PHALANGES.get(bone)!;
    // The last bone continues the one before it.
    const along: IAutoMovieVector3 | undefined = next.get(bone) ??
      (last ? rest.translation
        : anatomicalToRest && Q.rotateVector(anatomicalToRest.rotation, UP));
    if (along === undefined || V.length(along) === 0) continue;
    const out: IAutoMovieVector3 = V.scale(
      V.normalize(along),
      side === "left" ? 1 : -1,
    );
    const upright: IAutoMovieVector3 = V.subtract(UP, V.scale(out, out.y));
    if (V.length(upright) === 0) continue;
    const level: IAutoMovieVector3 = V.normalize(upright);
    const roll: number = rolled ? THUMB_ROLL : 0;
    const back: IAutoMovieVector3 = V.add(
      V.scale(level, AutoMovieGeometryMath.cos(roll)),
      V.scale(V.cross(out, level), AutoMovieGeometryMath.sin(roll)),
    );
    result.set(bone, {
      flexion: plain(V.cross(out, back)),
      // The ring and little fingers spread away from the middle one, the others toward the thumb.
      abduction: plain(V.scale(back, spread)),
      twist: plain(out),
    });
  }
  return result;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const THUMB_ROLL: number = HUMAN_FINGER_FORMS.thumb!.roll * Math.PI / 180;

/** A vector without a negative zero, which would be another content. */
function plain({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: x + 0, y: y + 0, z: z + 0 };
}
