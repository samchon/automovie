import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { QUADRUPED_SCAPULA_BONES } from "../quadruped-anatomy/QUADRUPED_SCAPULA_BONES";
import type { IQuadrupedWorldPosePose } from "../quadruped-placement/IQuadrupedWorldPosePose";
import type { IEquineSwimStrokeAngles } from "./IEquineSwimStrokeAngles";
import { prepareEquineSwimStroke } from "./prepareEquineSwimStroke";

/**
 * A floating horse's world pose at one second: the trunk carried level under a
 * placement, the neck raised by an authored angle with the head riding it, and
 * each limb at its own phase of its end's measured stroke
 * (`EquineSwimStroke`).
 *
 * Each shoulder blade stays at rest, so the fore limb's stroke turns from the
 * shoulder joint as before the blade existed. Each limb keeps its bar lengths
 * and attachments. Its upper bone takes the stroke's slope, degrees from
 * straight down toward the front; each lower bone then takes the included angle
 * the stroke gives at the joint above it, in the source's landmark convention
 * measured in the side view: the fore elbow on its dorsal side, the carpus and
 * fetlock on their palmar side; the stifle on its caudal side, the tarsus on
 * its dorsal side and the hind fetlock on its plantar side. A bar is turned
 * only about the model's lateral axis, so a limb's lateral offset and the bar's
 * own twist are unchanged.
 * Parameter neutral: The source's neutral model-space bone frames, each at its
 * bone's place in `AutoMovieArchetypeQuadrupedSkeleton.BONES`
 * (`QuadrupedWorldPose`).
 * Parameter placement: The trunk's carriage in the world: the neutral trunk frame
 * placed by it.
 * Parameter phases: Each limb's stroke phase, cycles.
 * Parameter neck: The neck's raise above its neutral carriage about its root,
 * degrees, positive up.
 * Returns: The world pose.
 */
export function prepareEquineSwimPose(
  neutral: readonly (IAutoMovieTransform | undefined)[],
): (
  placement: IAutoMovieTransform,
  phases: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>>,
  neck: number,
) => IQuadrupedWorldPosePose {
  const lateral: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(LATERAL);
  const foreStroke: (phase: number) => IEquineSwimStrokeAngles =
    prepareEquineSwimStroke("fore");
  const hindStroke: (phase: number) => IEquineSwimStrokeAngles =
    prepareEquineSwimStroke("hind");
  // Each bone's parent, at the bone's place in the skeleton's bones.
  const parents: readonly (AutoMovieArchetypeQuadrupedBody.Bone | null)[] =
    AutoMovieArchetypeQuadrupedSkeleton.BONES.map(PARENTS);
  return pose;

  function pose(
    placement: IAutoMovieTransform,
    phases: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>>,
    neck: number,
  ): IQuadrupedWorldPosePose {
    const frames: (IAutoMovieTransform | undefined)[] = [...neutral];

  // The neck turns about its root and the head rides it.
    const raise: IAutoMovieQuaternion = lateral(-neck);
    const root: IAutoMovieVector3 = neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX.neck]!.translation;
    for (const bone of ["neck", "head"] as const) {
      const frame: IAutoMovieTransform = neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!;
      frames[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] = {
      translation: AutoMovieEngineVector3.add(
        root,
        AutoMovieEngineQuaternion.rotateVector(
          raise,
          AutoMovieEngineVector3.subtract(frame.translation, root),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(raise, frame.rotation),
      scale: { ...frame.scale },
    };
    }

    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      const fore: boolean = limb.endsWith("Fore");
      const angles: IEquineSwimStrokeAngles = (fore ? foreStroke : hindStroke)(
        phases[limb],
      );

    // Side-view turn from each bar's direction to the next one's: the supplement of the front-side included angle.
      const fronts: readonly number[] = fore
        ? [angles.upper, 360 - angles.middle, 360 - angles.lower]
        : [360 - angles.upper, angles.middle, 360 - angles.lower];
      const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
      AutoMovieArchetypeQuadrupedBody.BONES[limb];
      let polar: number = angles.swing - 90;
      let origin: IAutoMovieVector3 = neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[chain[0]!]]!.translation;
      for (let k: number = 0; k < chain.length; k++) {
        const frame: IAutoMovieTransform = neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[chain[k]!]]!;
        const direction: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        });
        const turn: IAutoMovieQuaternion = lateral(
          (Math.atan2(direction.y, direction.z) * 180) / Math.PI - polar,
        );
        frames[AutoMovieArchetypeQuadrupedSkeleton.INDEX[chain[k]!]] = {
        translation: origin,
        rotation: AutoMovieEngineQuaternion.multiply(turn, frame.rotation),
        scale: { ...frame.scale },
      };
        if (k + 1 < chain.length) {
          const next: IAutoMovieTransform = neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX[chain[k + 1]!]]!;
          origin = AutoMovieEngineVector3.add(
          origin,
          AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.subtract(
              next.translation,
              frame.translation,
            ),
          ),
        );
          polar += 180 - fronts[k]!;
        }
      }
    }

  // Parent-local rotations of the posed model frames, the trunk placed in the world.
    const local: IAutoMovieQuaternion[] = [];
    frames.forEach((frame: IAutoMovieTransform | undefined, k: number): void => {
    if (frame === undefined) return;
    const parent: AutoMovieArchetypeQuadrupedBody.Bone | null = parents[k]!;
    if (parent !== null)
      local[k] = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(frames[AutoMovieArchetypeQuadrupedSkeleton.INDEX[parent]]!.rotation),
        frame.rotation,
      );
  });
    return {
      root: AutoMovieArchetypeFrame.compose(
        placement,
        frames[AutoMovieArchetypeQuadrupedSkeleton.INDEX.trunk]!,
      ),
      local,
    };
  }
}

/**
 * The model's lateral axis, about which every sagittal swim rotation turns.
 */
const LATERAL: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/**
 * The shared quadruped tree's parent of a bone, as
 * `AutoMovieArchetypeQuadrupedSkeleton.prepareOf` builds it.
 */
function PARENTS(
  bone: AutoMovieArchetypeQuadrupedBody.Bone,
): AutoMovieArchetypeQuadrupedBody.Bone | null {
  if (bone === "trunk") return null;
  if (bone === "hindquarters" || bone === "neck") return "trunk";
  if (bone === "head") return "neck";
  if (bone === "tail") return "hindquarters";
  if (bone === "leftForeScapula" || bone === "rightForeScapula") return "trunk";
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
      AutoMovieArchetypeQuadrupedBody.BONES[limb];
    const index: number = chain.indexOf(bone);
    if (index > 0) return chain[index - 1]!;
    if (index === 0)
      return limb === "leftFore" || limb === "rightFore"
        ? QUADRUPED_SCAPULA_BONES[limb]
        : "hindquarters";
  }
  throw new RangeError(`Unknown quadruped bone ${bone}`);
}
