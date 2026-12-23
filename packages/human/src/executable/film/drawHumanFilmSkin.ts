import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSkinWorkers,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
  type IAutoMovieRenderSkinWorkers,
} from "@automovie/render";
import * as THREE from "three";

import { HUMAN_REFERENCE_SAMPLING } from "../../internal/model/HUMAN_REFERENCE_SAMPLING";
import { prepareHumanSkinPose } from "../../internal/skin-rig/prepareHumanSkinPose";
import type { IHumanCapturePerson } from "../capture/IHumanCapturePerson";
import { bareHumanParameters } from "../capture/bareHumanParameters";
import { loadHumanCaptureSkin } from "../capture/loadHumanCaptureSkin";
import type { IHumanAppearanceChoice } from "../capture/hair/IHumanAppearanceChoice";
import type { IHumanAppearanceMount } from "../capture/hair/IHumanAppearanceMount";
import { prepareHumanAppearanceMount } from "../capture/hair/prepareHumanAppearanceMount";
import type { IHumanFilmFigure } from "./IHumanFilmFigure";
import { seatHumanTeeth } from "./seatHumanTeeth";

/**
 * Draw the person in the prepared skin with scalp hair, posed by the same sample as the
 * polygon man.
 *
 * @param person Who is drawn, as the capture subjects name them, whose skin archive is theirs too.
 * @param humanoid The skeleton that the performance turns.
 * @param played The performance, whose skin is solved from its start on while it plays.
 */
export async function drawHumanFilmSkin(
  { shape, parameters, drawn }: IHumanCapturePerson,
  humanoid: IAutoMovieSkeleton,
  played: IAutoMoviePerformanceReader,
): Promise<IHumanFilmFigure> {
  const prepared: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(
    { revision: shape, parameters: bareHumanParameters(parameters), drawn, ...HUMAN_REFERENCE_SAMPLING, contact: true },
    { entry: "src/executable/prepareHumanSkinArchive.ts" },
  );
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(prepared.model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate(prepared.jointAxes, prepared.restFrames);
  seatHumanTeeth(prepared.mouthMeshes, instance.model);
  const hair: IHumanAppearanceMount = prepareHumanAppearanceMount(prepared, instance);
  hair.apply(HAIR);

  const carry: ReturnType<typeof prepareHumanSkinPose> = prepareHumanSkinPose(humanoid, prepared);

  /** The skin poses its joints in its own frame, where the figure's group moves it. */
  function sampleOf({ id, motion }: IAutoMoviePerformanceReader.ISubject): IAutoMovieMotionSample {
    if (motion === null) throw new Error(`Performer "${id}" has no pose.`);
    return { ...motion, pose: { skeleton: prepared.skeleton.id, root: null, joints: carry(motion.pose.joints) } };
  }
  const workers: IAutoMovieRenderSkinWorkers = AutoMovieRenderSkinWorkers.browse();
  const play: ReturnType<typeof instance.prepareMotion> = instance.prepareMotion({
    interval: played.interval,
    read: (second: number): IAutoMovieMotionSample => {
      const sample: ReturnType<typeof played.read> = played.read({ filmSecond: second });
      if (!sample.success) throw new Error(sample.errors[0]!.reason, { cause: sample.errors });
      return sampleOf(sample.value.performers[0]!);
    },
  }, workers);
  // A failure reaches the film where it waits for a second.
  play.done.catch((): void => undefined).finally(workers.close);

  // The performance's body faces +Z and the skin's own frame faces +X.
  const facing: THREE.Group = new THREE.Group();
  facing.rotation.y = -Math.PI / 2;
  // Each was put on the floor in its own posture, and the skin's legs stand apart.
  facing.position.y = hipsOf(humanoid) - hipsOf(prepared.skeleton);
  facing.add(instance.model.object);
  const body: THREE.Group = new THREE.Group();
  body.add(facing);
  const object: THREE.Group = new THREE.Group();
  object.add(body);
  return {
    object,
    ready: play.ready,
    place: (performer: IAutoMoviePerformanceReader.ISubject, second: number): void => {
      const { root, motion } = performer;
      object.position.copy(root.position);
      object.quaternion.set(root.rotation.x, root.rotation.y, root.rotation.z, root.rotation.w);
      body.position.copy(motion?.pose.root?.translation ?? ORIGIN);
      const { x, y, z, w } = motion?.pose.root?.rotation ?? UNTURNED;
      body.quaternion.set(x, y, z, w);
      play(sampleOf(performer), second);
    },
    dispose: (): void => {
      hair.dispose();
      instance.dispose();
      template.dispose();
    },
  };
}

/** Rest height of the hips, metres. */
function hipsOf(skeleton: IAutoMovieSkeleton): number {
  return skeleton.bones.find(({ parent }): boolean => parent === null)!.rest.translation.y;
}

/** A cut to the jaw, so that playback carries what long hair costs. */
const HAIR: IHumanAppearanceChoice = {
  hair: { style: "bob", length: 240, curl: "I", hairline: "round", color: "brown" },
};

const ORIGIN: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
const UNTURNED: { x: number; y: number; z: number; w: number } = { ...ORIGIN, w: 1 };
