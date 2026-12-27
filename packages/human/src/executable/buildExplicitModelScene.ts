import type { IAutoMovieMark, IAutoMovieModel } from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";

import type { IHumanMatrixStage } from "./IHumanMatrixStage";
import { HUMAN_CAPTURE_RASTER as RASTER } from "./capture/HUMAN_CAPTURE_RASTER";
import { humanCaptureSphereDistance } from "./capture/humanCaptureSphereDistance";
import { createHumanMatrixStage } from "./createHumanMatrixStage";

/**
 * Draw one explicit model on the stage of the posed inspections.
 *
 * The model arrives at run time, so a comparison mesh stays outside the
 * package. A fixed view then shows it and a prepared figure without finish under
 * the same light, lens and crop. The model must use the figure frame: metres, +X
 * forward and +Y up.
 *
 * @param model Model to draw.
 */
export function buildExplicitModelScene(
  model: IAutoMovieModel,
): IAutoMovieRenderDrawScene {
  const template: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(model);
  let instance: IAutoMovieRenderModelInstance;
  try {
    instance = template.instantiate();
  } catch (error) {
    template.dispose();
    throw error;
  }
  const { scene, camera, centre, size, response }: IHumanMatrixStage =
    createHumanMatrixStage(model.id, instance.model.object, { form: true });
  camera.position
    .copy(centre)
    .add(new THREE.Vector3(0, 0, humanCaptureSphereDistance(size / 2)));
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  return {
    ...response,
    scene,
    camera,
    durationSeconds: 1 / 30,
    fps: 30,
    width: RASTER,
    height: RASTER,
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (): Promise<void> => {},
    dispose: (): void => {
      instance.dispose();
      template.dispose();
    },
  };
}
