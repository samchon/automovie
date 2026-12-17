import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { skinnedArchetypePart } from "../model-assembly/skinnedArchetypePart";
import { preparePoseQuadrupedRestFloor } from "../quadruped-footing/preparePoseQuadrupedRestFloor";

/**
 * Blend two poses of the same equid in world space and return the result in
 * the second placement. The poses share part and contact order.
 *
 * Bind the two keys once per track, as in ozz-animation's Interpolates
 * (744eb9d, sampling_job.cc). Use glTF 2.0 LINEAR interpolation,
 * including shortest-arc rotation and the breathing joints' scale.
 * https://github.com/KhronosGroup/glTF/blob/f6925ecaa292418b810369de31949e898e81a467/specification/2.0/Specification.adoc#interpolation-lerp
 *
 * @param floors The destination's solid bounds, shared with its placement.
 * @returns The posed model at a share from zero to one, raised as a whole
 * when any solid would cross the ground.
 */
export function prepareEquineBlend<Id extends string, D extends string>(
  from: AutoMovieArchetype<Id, D>,
  to: AutoMovieArchetype<Id, D>,
  fromPlacement: IAutoMovieTransform,
  toPlacement: IAutoMovieTransform,
  floors: ReturnType<typeof preparePoseQuadrupedRestFloor> =
    preparePoseQuadrupedRestFloor(to),
): (u: number) => AutoMovieArchetype<Id, D> {
  type Track = (u: number) => IAutoMovieTransform;
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    toPlacement.rotation,
  );
  const origin: IAutoMovieVector3 = { ...toPlacement.translation };
  const parts: readonly (Track | undefined)[] = to.parts.map(
    (part: IAutoMovieModelPart, index: number): Track | undefined => {
      // Skin stays in bind space. Its joint parts carry the deformation.
      if (part.transform === null || skinnedArchetypePart(part))
        return undefined;
      const start: IAutoMovieTransform | null | undefined = from.parts[index]?.transform;
      const end: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
        toPlacement, part.transform,
      );
      return track(start ? AutoMovieArchetypeFrame.compose(fromPlacement, start) : end, end);
    },
  );
  const contacts: readonly Track[] = to.affordances.map(
    (contact: IAutoMovieAffordance, index: number): Track =>
      track(
        AutoMovieArchetypeFrame.compose(
          fromPlacement,
          from.affordances[index]?.frame ?? contact.frame,
        ),
        AutoMovieArchetypeFrame.compose(toPlacement, contact.frame),
      ),
  );
  return blend;

  function track(a: IAutoMovieTransform, b: IAutoMovieTransform): Track {
    const rotate: (u: number) => IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.prepareSlerp(a.rotation, b.rotation);
    const move: (u: number) => IAutoMovieVector3 =
      AutoMovieCoreVector3.prepareLerp(a.translation, b.translation);
    const scale: (u: number) => IAutoMovieVector3 =
      AutoMovieCoreVector3.prepareLerp(a.scale, b.scale);
    return (u: number): IAutoMovieTransform => {
      if (u === 0 || u === 1)
        return AutoMovieArchetypeFrame.copy(u === 0 ? a : b);
      return { rotation: rotate(u), translation: move(u), scale: scale(u) };
    };
  }

  function blend(u: number): AutoMovieArchetype<Id, D> {
    let lowest: number = 0;
    const world: (IAutoMovieTransform | undefined)[] = parts.map(
      (
        read: Track | undefined,
        index: number,
      ): IAutoMovieTransform | undefined => {
        if (!read) return undefined;
        const frame: IAutoMovieTransform = read(u);
        lowest = Math.min(lowest, floors[index]!(to.parts[index]!, frame));
        return frame;
      },
    );
    // Lowering the origin by the penetration lifts every local frame equally.
    const shifted: IAutoMovieVector3 = { ...origin, y: origin.y + lowest };
    function local(frame: IAutoMovieTransform): IAutoMovieTransform {
      return {
        rotation: AutoMovieCoreQuaternion.multiply(inverse, frame.rotation),
        translation: AutoMovieCoreQuaternion.rotateVector(
          inverse,
          AutoMovieCoreVector3.subtract(frame.translation, shifted),
        ),
        scale: frame.scale,
      };
    }
    return to.reposed(
      to.parts.map(
        (part: IAutoMovieModelPart, index: number): IAutoMovieModelPart => {
          const frame: IAutoMovieTransform | undefined = world[index];
          return frame ? { ...part, transform: local(frame) } : part;
        },
      ),
      contacts.map((read: Track): IAutoMovieTransform => local(read(u))),
    );
  }
}
