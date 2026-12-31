import type {
  IAutoMovieMark,
  IAutoMovieModel,
  IAutoMovieRenderDrawable,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSemanticMask,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";

import type { IHumanMatrixStage } from "./IHumanMatrixStage";
import { HUMAN_CAPTURE_RASTER } from "./capture/HUMAN_CAPTURE_RASTER";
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
 * Each drawn part is bound to its own semantic mask entry so the `mask` pass
 * identifies part ownership on every triangle and seam.
 *
 * @param model Model to draw.
 */
export function buildExplicitModelScene(
  model: IAutoMovieModel,
): IAutoMovieRenderDrawScene {
  const template: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(model);
  let instance: IAutoMovieRenderModelInstance | undefined;
  let disposed: boolean = false;
  function release(errors: unknown[]): void {
    if (disposed) return;
    disposed = true;
    try {
      instance?.dispose();
    } catch (error) {
      errors.push(error);
    }
    try {
      template.dispose();
    } catch (error) {
      errors.push(error);
    }
    if (errors.length > 1) throw new AggregateError(errors, "Explicit scene cleanup failed.");
    if (errors.length) throw errors[0];
  }
  try {
    instance = template.instantiate();
    const { scene, camera, centre, size, response }: IHumanMatrixStage =
      createHumanMatrixStage(model.id, instance.model.object, { form: true });
    attachPartMask(scene, model, instance);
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
      width: HUMAN_CAPTURE_RASTER,
      height: HUMAN_CAPTURE_RASTER,
      marks: (): readonly IAutoMovieMark[] => [],
      seek: async (): Promise<void> => {},
      dispose: (): void => release([]),
    };
  } catch (error) {
    release([error]);
    throw error;
  }
}

/** Bind each part object to a distinct semantic mask entry for per-part coloring. */
function attachPartMask(
  scene: THREE.Scene,
  model: IAutoMovieModel,
  instance: IAutoMovieRenderModelInstance,
): void {
  const drawables: IAutoMovieRenderDrawable[] = [];
  for (const [partId, object] of instance.model.parts) {
    const id: string = `part:${partId}`;
    AutoMovieRenderSemanticMask.bindNode(object, id);
    drawables.push({
      id,
      kind: "part",
      label: partId,
      owner: null,
      nodes: [id],
    });
  }
  if (drawables.length === 0) return;
  const design: IAutoMovieSceneDisplay = {
    id: model.id,
    name: model.name,
    nodes: [],
    cameras: [],
    lights: [],
  };
  const derived = AutoMovieRenderSemanticMask.deriveAutoMovieSemanticMask({
    scene: design,
    drawables,
  });
  if (!derived.success)
    throw new Error(
      `Failed to derive per-part semantic mask for "${model.id}": ${derived.errors.map(({ reason }) => reason).join("; ")}`,
    );
  AutoMovieRenderSemanticMask.attach(scene, { design, mask: derived.value });
}
