import { AutoMovieGeometryGravity } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
  IAutoMovieError,
  IAutoMovieMotionPerformance,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionGarmentPose } from "@automovie/motions";

import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundBodies } from "./PlaygroundBodies";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playgroundEntityLaw } from "./playgroundEntityLaw";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/playground/package/playgroundGarments.ts",
  line: 1,
  column: 1,
};

/**
 * Hang the declared garments of a composition on their wearers.
 *
 * All garments of one wearer are layers of one dressing, the inner ones listed first, so
 * they rest on each other.
 *
 * @param composition The people, objects and garments.
 * @param models The model of each object that could be built, by subject.
 * @returns A prop for each garment, and a finding for each whose wearer is not there.
 */
export function playgroundGarments(
  composition: Pick<IPlaygroundComposition, "performers" | "objects" | "garments">,
  models: ReadonlyMap<string, SceneArchetype.Model>,
): IAutoMovieResult<IAutoMovieMotionPerformance.IProp[], IAutoMovieError> {
  const value: IAutoMovieMotionPerformance.IProp[] = [];
  const errors: IAutoMovieError[] = [];
  const dressings: Map<string, IAutoMovieDressing | null> = new Map();
  for (const { subject, wearer, band } of composition.garments ?? []) {
    let dressing: IAutoMovieDressing | null | undefined = dressings.get(wearer);
    if (dressing === undefined) {
      dressing = playgroundGarments.dressing(composition, wearer, models);
      dressings.set(wearer, dressing);
    }
    const frame: IAutoMovieRigidTransform | null = placed(composition, wearer);
    if (dressing === null || frame === null) {
      errors.push(playgroundGarments.absent(subject, wearer));
      continue;
    }
    value.push({
      id: subject,
      location: LOCATION,
      frame,
      points: {},
      // @todo Waits for the engine to let cloth follow every rig. Until then an animal's or
      //   an object's garment is named by a finding of the performance and is not drawn.
      soft: AutoMovieMotionGarmentPose.follow({
        wearer,
        cloth: {
          type: "layer",
          dressing,
          layer: subject,
          band,
          // The wearer's displayed body joins the floor here as the cloth follows it.
          // @todo Waits for the scene's own ground in place of a level floor at 0.
          colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
          selfCollision: true,
          // @todo Waits for the engine to choose steps and iterations from the cloth's
          //   stiffness and mesh. Then a garment states neither.
          solver: {
            // The implicit cloth is stable at any step, so it takes one for each of 60 frames.
            fixedStepDuration: 1 / 60,
            maxSteps: 3600,
            iterations: 10,
            referenceSpeed: 1,
            gravity: AutoMovieGeometryGravity.down(),
            drag: 0,
          },
        },
      }),
    });
  }
  return errors.length === 0 ? { success: true, value } : { success: false, value, errors };
}

export namespace playgroundGarments {
  /**
   * Everything one subject wears, the innermost garment first.
   *
   * @returns The dressing, or null when no such person or built object is placed.
   */
  export function dressing(
    composition: Pick<IPlaygroundComposition, "performers" | "garments">,
    wearer: string,
    models: ReadonlyMap<string, SceneArchetype.Model>,
  ): IAutoMovieDressing | null {
    const performer = composition.performers.find(({ subject }) => subject === wearer);
    const body: IAutoMovieDressing["wearer"] | undefined = performer === undefined
      ? models.get(wearer)?.declaration
      : PlaygroundBodies.source(performer.body, wearer);
    if (body === undefined) return null;
    return {
      type: "dressing",
      id: `${wearer}.dressing`,
      location: LOCATION,
      wearer: body,
      layers: (composition.garments ?? [])
        .filter((garment) => garment.wearer === wearer)
        .map(({ subject, layer }): IAutoMovieDressing.ILayer => ({
          ...layer,
          id: subject,
          location: LOCATION,
          // Two people may wear the same pattern in their own sizes.
          garment: { ...layer.garment, id: `${subject}.cut` },
        })),
    };
  }

  /** The finding of a garment whose wearer is not in the scene. */
  export function absent(subject: string, wearer: string): IAutoMovieError {
    return PlaygroundConstraintRefusal.finding(
      subject, "garments.wearer", wearer,
      `Nobody and nothing in the scene is named ${wearer}.`,
      "Name a performer or an object of the composition as the wearer.",
    );
  }
}

/** Where the person or the object of a name stands at the start. */
function placed(
  { performers, objects }: Pick<IPlaygroundComposition, "performers" | "objects">,
  wearer: string,
): IAutoMovieRigidTransform | null {
  const at = [...performers, ...(objects ?? [])].find(({ subject }) => subject === wearer);
  return at === undefined ? null : playgroundEntityLaw.placement(at);
}
