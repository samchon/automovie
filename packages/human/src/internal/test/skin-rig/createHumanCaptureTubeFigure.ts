import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieRigChannel,
  IAutoMovieSkinRig,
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
 * @param targets Shapes that the tube lacks. Each moves one vertex, so that its weight can be read, and has a
 *   channel of its own name.
 */
export function createHumanCaptureTubeFigure(
  prepared: IAutoMovieHumanPreparedSkin,
  targets: readonly string[] = [],
): IHumanCaptureFigure {
  const own: readonly IAutoMovieMeshMorphTarget[] = prepared.bodyMesh.targets ?? [];
  const added: IAutoMovieMeshMorphTarget[] = targets
    .filter((name) => own.every((target) => target.name !== name))
    .map((name) => ({ name, indices: [0], positions: [0, 0.001, 0], normals: null }));
  const skin: IAutoMovieSkinRig = prepared.model.rig!;
  const channels: readonly IAutoMovieRigChannel[] = skin.rig.channels ?? [];
  const model: IAutoMovieModel = added.length === 0 ? prepared.model : {
    ...prepared.model,
    parts: prepared.model.parts.map((part) => part.id !== "body" ? part : {
      ...part, geometry: { type: "mesh", mesh: { ...prepared.bodyMesh, targets: [...own, ...added] } },
    }),
    rig: {
      ...skin,
      rig: {
        ...skin.rig,
        channels: [
          ...channels,
          ...added.filter(({ name }) => channels.every(({ id }) => id !== name))
            .map(({ name }): IAutoMovieRigChannel => ({ id: name, unit: "share", range: { least: 0, most: 1 }, rest: 0 })),
        ],
      },
    },
  };
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate();
  const { root, scene, camera, centre, size, light }: ReturnType<typeof createHumanMatrixStage> =
    createHumanMatrixStage("tube", instance.model.object);
  return {
    person: "tube", prepared: added.length === 0 ? prepared : { ...prepared, model }, instance, root, scene, camera, centre, size, light, touch, raster: 128,
    relaxed: { UpperArm: 0, UpperLeg: 0, Foot: 0 },
    dispose: (): void => {
      instance.dispose();
      template.dispose();
    },
  };
}
