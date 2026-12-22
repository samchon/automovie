import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import { readPerformance } from "../takes/package/readPerformance";
import { requireSceneResult } from "./requireSceneResult";

/**
 * Read a placed prop's affordance where the take displays it: the model is
 * articulated to the performance's state for that prop at that second, and the
 * affordance's model frame is composed with the prop's displayed frame.
 *
 * @param performance The planned performance reader.
 * @param model The prop's archetype model, at rest.
 * @param subject The prop's scene id.
 * @param id The affordance id.
 * @param seconds The film second.
 * @returns The articulated affordance and its world frame in metres.
 */
export function sceneAffordanceFrame(
  performance: Pick<IAutoMoviePerformanceReader, "actions" | "prop" | "propPose" | "read">,
  model: prepareGalleryModel.IPoseable,
  subject: string,
  id: string,
  seconds: number,
): sceneAffordanceFrame.IPlaced {
  return sceneAffordanceFrame.prepare(performance, model, subject)(seconds)(id);
}
export namespace sceneAffordanceFrame {
  /** An affordance as the take displays it. */
  export interface IPlaced {
    /** The affordance of the articulated model, in model coordinates. */
    site: IAutoMovieAffordance;

    /** Its frame in the world, metres. */
    pose: IAutoMovieTransform;
  }

  /** Read any affordance on a prop already placed and articulated at one film second. */
  export type AtTime = (id: string) => IPlaced;

  /**
   * Bind a prop's trajectory and articulation readers once, then resolve
   * affordances at each film second. Empty articulation states read directly
   * from the rest model without posing, and multiple affordances read at the
   * same second share one pose.
   *
   * @param performance The planned performance reader.
   * @param model The prop's archetype model, at rest.
   * @param subject The prop's scene id.
   * @returns A reader that binds one film second and resolves affordances by id.
   */
  export function prepare(
    performance: Pick<IAutoMoviePerformanceReader, "actions" | "prop" | "propPose" | "read">,
    model: prepareGalleryModel.IPoseable,
    subject: string,
  ): (seconds: number) => AtTime {
    const propAt: (seconds: number) => IAutoMovieRigidTransform =
      readPerformance.prop(performance, subject);
    const stateAt: (seconds: number) => Record<string, number> =
      readPerformance.state(performance, subject);
    return (seconds: number): AtTime => {
      const root: IAutoMovieRigidTransform = propAt(seconds);
      const state: Record<string, number> = stateAt(seconds);
      let empty: boolean = true;
      for (const _ in state) {
        empty = false;
        break;
      }
      const posed: prepareGalleryModel.IPoseable = empty
        ? model
        : requireSceneResult(prepareGalleryModel.pose(model, state));
      const base: IAutoMovieTransform = {
        translation: root.position,
        rotation: root.rotation,
        scale: { x: 1, y: 1, z: 1 },
      };
      return (id: string): IPlaced => {
        const site: IAutoMovieAffordance = posed.affordance(id);
        return {
          site,
          pose: AutoMovieGeometryTransform.compose(base, site.frame),
        };
      };
    };
  }
}
