import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";

import type { IHumanCaptureFigure } from "../../../executable/capture/IHumanCaptureFigure";
import { prepareHumanCaptureTouch } from "../../../executable/capture/prepareHumanCaptureTouch";
import { createHumanMatrixStage } from "../../../executable/createHumanMatrixStage";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

/** The tube has the joints of a person and none of the surface, so an average person gives its touches. */
const touch: IHumanCaptureFigure["touch"] = prepareHumanCaptureTouch(HUMAN_TEST_PEOPLE.averageMan.params);

/**
 * Stand a synthetic person on the stage of the captures.
 *
 * @param targets Shapes that the tube lacks. Each moves one vertex, so that its weight can be read.
 */
export function createHumanCaptureTubeFigure(
  prepared: IAutoMovieHumanPreparedSkin,
  targets: readonly string[] = [],
): IHumanCaptureFigure {
  const own: readonly IAutoMovieMeshMorphTarget[] = prepared.bodyMesh.targets ?? [];
  const added: IAutoMovieMeshMorphTarget[] = targets
    .filter((name) => own.every((target) => target.name !== name))
    .map((name) => ({ name, indices: [0], positions: [0, 0.001, 0], normals: null }));
  const model: IAutoMovieModel = added.length === 0 ? prepared.model : {
    ...prepared.model,
    parts: prepared.model.parts.map((part) => part.id !== "body" ? part : {
      ...part, geometry: { type: "mesh", mesh: { ...prepared.bodyMesh, targets: [...own, ...added] } },
    }),
  };
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate(prepared.jointAxes, prepared.restFrames);
  const { root, scene, camera, centre, size, light }: ReturnType<typeof createHumanMatrixStage> =
    createHumanMatrixStage("tube", instance.model.object);
  return {
    person: "tube", prepared: { ...prepared, model }, instance, root, scene, camera, centre, size, light, touch, raster: 128,
    dispose: (): void => {
      instance.dispose();
      template.dispose();
    },
  };
}
