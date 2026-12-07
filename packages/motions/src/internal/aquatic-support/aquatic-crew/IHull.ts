import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A hull frame reader from the action's film clock, with poised local contact
 * anchors.
 */
export interface IHull {
  /**
   * Supporting prop id.
   */
  id: string;
  /**
   * Carrier orientation before the action, expressed as world to hull.
   */
  inverse: IAutoMovieQuaternion;
  /**
   * Entered carrier transform.
   */
  origin: IAutoMovieRigidTransform;
  /**
   * Local position of the entered root.
   */
  root: IAutoMovieVector3;
  /**
   * Ankle targets relative to the hull at the entered phase.
   */
  feet: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>;
  /**
   * Carrier state at a local action second.
   */
  frame(t: number): IAutoMovieRigidTransform;
  /**
   * The named articulated world grip of each side, when authored, at a local
   * action second.
   */
  grip: Readonly<
    Record<AutoMovieHumanSide, (t: number) => IAutoMovieVector3 | undefined>
  >;
  /**
   * Entered travel of a named hull articulation in its own unit.
   */
  travel(articulation: string): number;
}
