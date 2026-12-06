import type { IAutoMovieShotPerformance } from "../cinematics/IAutoMovieShotPerformance";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieSceneNode } from "../scene/IAutoMovieSceneNode";
import type { IAutoMovieSkeleton } from "../skeleton/IAutoMovieSkeleton";
import type { IAutoMovieCompiledFormation } from "./IAutoMovieCompiledFormation";
import type { IAutoMovieShotPredicateJointAngle } from "./IAutoMovieShotPredicateJointAngle";
import type { IAutoMovieShotSpatialSelector } from "./IAutoMovieShotSpatialSelector";
import type { IAutoMovieSubjectBox } from "./IAutoMovieSubjectBox";

/**
 * Where the subjects a shot contract names stand in its compiled artifacts, at
 * any shot-local second, built once per {@link realizeShotContract} call by
 * {@link createShotContractSubjectReader}.
 *
 * Every lookup by id takes the first record carrying that id, so a duplicated
 * id grades against its first record and stays the artifact validators'
 * refusal. A node's world placement at a second is its staged transform, each
 * of translation, rotation and scale overridden by the object-motion channel
 * active then, with a rigged node's posed root folded in at identity scale. A
 * method that cannot place what it was asked about throws an `Error` naming the
 * missing node, rig, motion, landmark or formation; the grade catches it and
 * records the predicate or camera subject as failing rather than guessing a
 * position.
 */
export interface IAutoMovieShotContractSubjectReader {
  /**
   * The compiled scene node with this id, or `undefined` when the scene has
   * none.
   */
  node(id: string): IAutoMovieSceneNode | undefined;

  /**
   * The compiled formation with this id, or `undefined` when no compiled
   * formation carries it, including when `compiled.formations` is omitted.
   */
  formation(id: string): IAutoMovieCompiledFormation | undefined;

  /**
   * The shot's performance of this scene node, or `undefined` when the node is
   * not performed in this shot.
   */
  performance(node: string): IAutoMovieShotPerformance | undefined;

  /**
   * The node's rig: its model's skeleton when the model is among the compiled
   * models, otherwise the caller's `skeleton` lookup, otherwise `null`.
   */
  skeleton(node: IAutoMovieSceneNode): IAutoMovieSkeleton | null;

  /**
   * Prepare one joint angle in degrees at a shot-local second. An unauthored
   * angle is zero. A performed node uses its performance's clip-local clock.
   * Throws for an absent node, bone or motion.
   */
  prepareJointAngle(
    actor: string,
    bone: IAutoMovieShotPredicateJointAngle["bone"],
    axis: IAutoMovieShotPredicateJointAngle["axis"],
  ): (t: number) => number;

  /**
   * The world point, in metres, a predicate selector names at a shot-local
   * second: a literal point, a world landmark, a node's placed translation, or
   * a formation's compiled centroid carried by its cue at that second.
   *
   * Throws when the landmark, node or compiled formation it names is absent, or
   * the node's pose cannot be sampled.
   */
  prepareSpatial(
    selector: IAutoMovieShotSpatialSelector,
  ): (t: number) => IAutoMovieVector3;

  /** Prepare two selectors sharing one object-motion sample at each second. */
  prepareSpatialPair(
    from: IAutoMovieShotSpatialSelector,
    to: IAutoMovieShotSpatialSelector,
  ): (t: number) => [IAutoMovieVector3, IAutoMovieVector3];

  /** Prepare the camera subjects and read their shared object channels once per shot second. */
  prepareCameraSubjects(
    subjects: readonly string[],
  ): (t: number) => readonly IAutoMovieShotContractSubjectReader.ICameraSubject[];
}

/** The camera subject a shot contract reads. */
export namespace IAutoMovieShotContractSubjectReader {
  /** Resolve one subject's placement and return the reader for its world box. */
  export type ICameraSubject = () => () => IAutoMovieSubjectBox;
}
