import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeEquineHobble } from "../../animals/equine/AutoMovieArchetypeEquineHobble";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { EQUINE_HOBBLE_WORLD } from "./EQUINE_HOBBLE_WORLD";

/**
 * A cuff's world frame on a fore cannon of a sample: the cannon's frame moved
 * down its axis to `AutoMovieArchetypeEquineHobble.ABOVE` above the cannon's
 * lower end.
 * @param sample The equid's ride sample.
 * @param limb The fore whose cannon carries the cuff.
 * @returns The cuff's frame, in the world.
 * @throws {Error} For a cannon missing, unplaced, or not a capsule or cylinder bar.
 */
export function cuffEquineHobbleArchetype<Id extends string, D extends string>(
  sample: AutoMovieArchetypeRide.ISample<Id, D>,
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
): IAutoMovieTransform {
  const id: string = AutoMovieArchetypeQuadrupedBody.BONES[limb][2];
  const cannon: IAutoMovieModelPart | undefined = sample.archetype.parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === id,
  );
  if (cannon === undefined || cannon.transform === null)
    throw new Error(`equine part ${id} is missing or unplaced`);
  if (
    cannon.geometry.type !== "primitive" ||
    (cannon.geometry.shape.type !== "capsule" &&
      cannon.geometry.shape.type !== "cylinder")
  )
    throw new Error(
      `equine part ${cannon.id} is not a capsule or cylinder bar`,
    );
  const frame: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    sample.placement,
    cannon.transform,
  );
  const length: number = cannon.geometry.shape.height;
  const down: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    frame.rotation,
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  return {
    translation: AutoMovieCoreVector3.addScaled(
      frame.translation,
      down,
      length / 2 - AutoMovieArchetypeEquineHobble.ABOVE,
    ),
    rotation: frame.rotation,
    scale: AutoMovieArchetypeFrame.copy(EQUINE_HOBBLE_WORLD).scale,
  };
}
