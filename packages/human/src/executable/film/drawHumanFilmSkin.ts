import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSceneMotion,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";

import { HUMAN_REFERENCE_SAMPLING } from "../../internal/model/HUMAN_REFERENCE_SAMPLING";
import { bareHumanParameters } from "../capture/bareHumanParameters";
import { loadHumanCaptureSkin } from "../capture/loadHumanCaptureSkin";
import type { IHumanFilmFigure } from "./IHumanFilmFigure";

/**
 * Draw the person in the prepared skin, posed by the same sample as the polygon man.
 *
 * @param revision The shape's name in the archive cache of the capture subjects.
 * @param parameters The person's measurements.
 */
export async function drawHumanFilmSkin(
  revision: string,
  parameters: IAutoMovieHumanParameters,
): Promise<IHumanFilmFigure> {
  const prepared: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(
    { revision, parameters: bareHumanParameters(parameters), ...HUMAN_REFERENCE_SAMPLING, contact: true },
    { entry: "src/executable/prepareHumanSkinArchive.ts" },
  );
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(prepared.model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate(prepared.jointAxes, prepared.restFrames);

  // The performance's body faces +Z and the skin's own frame faces +X.
  const facing: THREE.Group = new THREE.Group();
  facing.rotation.y = -Math.PI / 2;
  facing.add(instance.model.object);
  const body: THREE.Group = new THREE.Group();
  body.add(facing);
  const object: THREE.Group = new THREE.Group();
  object.add(body);
  return {
    object,
    place: ({ id, root, motion }: IAutoMoviePerformanceReader.ISubject): void => {
      if (motion === null) throw new Error(`Performer "${id}" has no pose.`);
      object.position.copy(root.position);
      object.quaternion.set(root.rotation.x, root.rotation.y, root.rotation.z, root.rotation.w);
      const { root: moved, joints } = motion.pose;
      body.position.copy(moved?.translation ?? ORIGIN);
      const { x, y, z, w } = moved?.rotation ?? UNTURNED;
      body.quaternion.set(x, y, z, w);
      AutoMovieRenderSceneMotion.applyExpression(instance.model, motion.expression, motion.visemes, motion.voiceEffort);
      instance.applyPose({ skeleton: prepared.skeleton.id, root: null, joints });
    },
    dispose: (): void => {
      instance.dispose();
      template.dispose();
    },
  };
}

const ORIGIN: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
const UNTURNED: { x: number; y: number; z: number; w: number } = { ...ORIGIN, w: 1 };
