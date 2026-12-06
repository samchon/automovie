import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { QuadrupedFramesModel } from "./QuadrupedFramesModel";
import { QuadrupedRecord } from "./QuadrupedRecord";

/**
 * Prepare model-space link frames directly from displayed parts. The pose
 * keeps the source model's part order and supplies the current transforms.
 */
export function prepareQuadrupedFrames(
  source: Pick<AutoMovieArchetype, "parts">,
  bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
): (animal: QuadrupedFramesModel) => readonly IAutoMovieTransform[] {
  const indices: readonly number[] = bones.map(
    (bone: AutoMovieArchetypeQuadrupedBody.Bone): number =>
      source.parts.findIndex(
        (part: IAutoMovieModelPart): boolean => part.id === bone,
      ),
  );
  return (animal: QuadrupedFramesModel): readonly IAutoMovieTransform[] => {
    const barrel: AutoMovieArchetypeQuadrupedBody.IBarrel =
      QuadrupedRecord(animal).barrel;
    return bones.map(
      (
        bone: AutoMovieArchetypeQuadrupedBody.Bone,
        index: number,
      ): IAutoMovieTransform => {
        const part: IAutoMovieModelPart | undefined =
          animal.parts[indices[index]!];
        if (part?.transform === undefined || part.transform === null)
          throw new RangeError(`The quadruped has no transformed ${bone} part`);
        const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
        const transform: IAutoMovieTransform = part.transform;
        let half: number;
        if (bone === "trunk" || bone === "hindquarters")
          half = barrel[bone].length / 2;
        else if (
          geometry.type === "primitive" &&
          (geometry.shape.type === "cylinder" ||
            geometry.shape.type === "capsule")
        )
          half = geometry.shape.height / 2;
        else
          throw new RangeError(`The quadruped ${bone} is not an actual rigid bar`);
        return {
          translation: AutoMovieEngineVector3.subtract(
            transform.translation,
            AutoMovieEngineQuaternion.rotateVector(transform.rotation, {
              x: 0,
              y: half,
              z: 0,
            }),
          ),
          rotation: { ...transform.rotation },
          scale: { ...transform.scale },
        };
      },
    );
  };
}
