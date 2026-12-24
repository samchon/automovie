import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieAffordance, IAutoMovieRigidTransform } from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { playgroundEntityPlan } from "../../playground/package/playgroundEntityPlan";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import { sceneFrame } from "./sceneFrame";

/**
 * Read the sites of a placed object in the world, at any state of its joints.
 *
 * @param object The object as the scene places it.
 * @param compiler The session to build its model in; one of its own when absent.
 * @returns Its sites and how far its joints go.
 * @throws The construction findings when the producer cannot build the model.
 */
export function preparePlacedObject(
  object: IPlaygroundComposition.IObject,
  compiler?: AutoMovieCompiler,
): preparePlacedObject.IContacts {
  const rest: SceneArchetype.Model = SceneArchetype.model(object, undefined, compiler);
  const root: IAutoMovieRigidTransform = playgroundEntityPlan.placement(object);
  return {
    travel(id: string): number {
      const { travel }: IAutoMovieAffordance = rest.affordance(id);
      if (travel === undefined || travel === null)
        throw new Error(`The site ${id} of ${object.subject} states no travel.`);
      return travel;
    },
    at(state?: preparePlacedObject.State): (id: string) => IAutoMovieRigidTransform {
      const posed: SceneArchetype.Model =
        state === undefined ? rest : ArchetypeRegistry.requireValue(ArchetypeRegistry.pose(rest, state));
      return (id: string): IAutoMovieRigidTransform => {
        const { translation, rotation } = posed.affordance(id).frame;
        return {
          position: sceneFrame.add(root.position, sceneFrame.rotateVector(root.rotation, translation)),
          rotation: sceneFrame.multiply(root.rotation, rotation),
        };
      };
    },
  };
}
export namespace preparePlacedObject {
  /** Joints by name, each in its authored units: one number, or one for each of its axes. */
  export type State = Readonly<Record<string, number | readonly number[]>>;

  /** The sites of a placed object. */
  export interface IContacts {
    /** How far the joint that a site belongs to goes, in the joint's units. */
    travel(id: string): number;

    /** The world frame of a site by its id, at a state of the joints; at rest when absent. */
    at(state?: State): (id: string) => IAutoMovieRigidTransform;
  }
}
