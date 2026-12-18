import type {
  IAutoMovieModel,
  IAutoMovieOperationState,
  IAutoMovieRigidTransform,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { modelRestParts } from "../../model-rest-geometry/modelRestParts";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../../rigid-transforms/transform/identity";
import { boundWorldPoints } from "../../world-point-bounds/boundWorldPoints";
import type { IBuildingLeaf } from "../buildings/IBuildingLeaf";
import { poseBuildingLeaves } from "../buildings/poseBuildingLeaves";

/**
 * The box about what does not move, then one about each leaf in each state.
 *
 * @param fixed What does not move.
 * @param leaves What moves, each after the one that carries it.
 * @param states The travels to measure.
 */
export function boxLiftParts(
  fixed: IAutoMovieModel,
  leaves: readonly IBuildingLeaf[],
  states: readonly IAutoMovieOperationState[],
): IAutoMovieSubjectBox[] {
  const boxes: IAutoMovieSubjectBox[] = [];
  measure(fixed, identity());
  for (const { panels } of states) {
    const frames: ReadonlyMap<string, IAutoMovieTransform> = poseBuildingLeaves(
      leaves,
      panels,
    );
    for (const { joint, model } of leaves) measure(model, frames.get(joint)!);
  }
  return boxes;

  function measure(
    model: IAutoMovieModel,
    { translation, rotation }: IAutoMovieTransform,
  ): void {
    const frame: IAutoMovieRigidTransform = { position: translation, rotation };
    const box: IAutoMovieSubjectBox | null = boundWorldPoints(
      modelRestParts(model)
        .flatMap(({ points }): IAutoMovieVector3[] => points)
        .map(preparePoint(frame)),
    );
    if (box !== null) boxes.push(box);
  }
}
