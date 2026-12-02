import type {
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieCompiledShotSource,
  IAutoMovieFormationBounds,
  IAutoMovieFormationMotion,
  IAutoMovieSampledChannel,
  IAutoMovieSampledFormationMotion,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";

/*
 * One event subject as a sound source at a shot-local second: where its members
 * are centred, how many there are, how far they spread, which model they are
 * and whether the shot moves it.
 *
 * A subject is a scene node (one member, no size), a formation, or an instance
 * set (a member count and a compiled bounding box). Only the count and the box
 * are read, never the individual slots: a compact formation deliberately never
 * stores its members, and a source that had to expand a hundred thousand of
 * them to be heard would not be heard at all.
 *
 * The compiled runtime publishes a member count and an axis-aligned box, so a
 * group's members are approximated as uniformly distributed over that box.
 * Count and bounds alone do not determine an actual distribution. A formation's
 * box is transformed by its live cue first (transformFormationBounds), because
 * a cue that rescales spacing changes the approximation the mix uses.
 *
 * `sampled` is the shot's object motions sampled at `time` by place among
 * `keys` (prepareSampleClipSequence), read for a node's translation and scale. Returns
 * undefined for an id that names none of the three.
 */
export function prepareSampleSoundSubject(
  compiled: IAutoMovieCompiledShotSource,
  subject: string,
  keys: readonly string[],
): (
  t: number,
  sampled: readonly (IAutoMovieSampledChannel | undefined)[],
) => prepareSampleSoundSubject.ISample | undefined {
  const node: IAutoMovieSceneNode | undefined = compiled.scene.nodes.find(
    (candidate: IAutoMovieSceneNode): boolean => candidate.id === subject,
  );
  if (node !== undefined) {
    const translationAt: number = keys.indexOf(`node:${subject}:translation`);
    const scaleAt: number = keys.indexOf(`node:${subject}:scale`);
    return (_t, sampled) => {
      const translation: number[] | undefined = sampled[translationAt]?.value;
      const scale: IAutoMovieVector3 = vector(
        sampled[scaleAt]?.value,
        node.transform.scale,
      );
      return {
        centroid: vector(translation, node.transform.translation),
        count: 1,
        variance: 0,
        model: node.model,
        scale: Math.max(Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z)),
        moving: translation !== undefined,
      };
    };
  }
  const formation: IAutoMovieCompiledFormation | undefined =
    compiled.formations.find(
      (candidate: IAutoMovieCompiledFormation): boolean =>
        candidate.id === subject,
    );
  if (formation !== undefined) {
    const cues = compiled.formationMotions ?? [];
    const sample = AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(
      cues,
      formation.id,
    );
    const centroidAt = AutoMovieEnginePopulationFormation.prepareTransformFormationPoint(
      formation.centroid,
      formation.anchor,
      formation.facingDeg,
    );
    const boundsAt = AutoMovieEnginePopulationFormation.prepareTransformFormationBounds(
      formation.bounds,
      formation.anchor,
      formation.facingDeg,
    );
    const moving = cues.some(
      (cue: IAutoMovieFormationMotion): boolean => cue.formation === formation.id,
    );
    return (t) => {
      const motion: IAutoMovieSampledFormationMotion = sample(t);
      return {
        centroid: centroidAt(motion),
        count: formation.count,
        variance: boxVariance(boundsAt(motion)),
        model: formation.model,
        scale: 1,
        moving,
      };
    };
  }
  const instances: IAutoMovieCompiledInstanceSet | undefined =
    compiled.instanceSets.find(
      (candidate: IAutoMovieCompiledInstanceSet): boolean =>
        candidate.id === subject,
    );
  const result = instances === undefined
    ? undefined
    : {
        centroid: instances.centroid,
        count: instances.count,
        variance: boxVariance(instances.bounds),
        model: instances.model,
        scale: 1,
        moving: false,
      };
  return () => result;
}

export namespace prepareSampleSoundSubject {
  /*
   * One subject's contribution to an event's sound source.
   */
  export interface ISample {
    /*
     * Modeled centre in the shot's world metre frame; temporary subject
     * records may borrow it.
     */
    centroid: IAutoMovieVector3;

    /*
     * Equal-source member count supplied by the compiled subject.
     */
    count: number;

    /*
     * Modeled mean squared radius about centroid, in square metres.
     */
    variance: number;

    /*
     * Model id each member places.
     */
    model: string;

    /*
     * Largest absolute scale component a member's model is drawn at.
     */
    scale: number;

    /*
     * Whether the shot samples this subject's position from motion: a node
     * translation channel already started at the second, or a formation cue.
     */
    moving: boolean;
  }
}

/*
 * A sampled three-component channel value, or the rest value without one.
 */
function vector(
  value: readonly number[] | undefined,
  rest: IAutoMovieVector3,
): IAutoMovieVector3 {
  return value === undefined
    ? rest
    : { x: value[0]!, y: value[1]!, z: value[2]! };
}

/*
 * The mean squared distance from the center of an axis-aligned box to a point
 * drawn uniformly inside it: `(hx^2 + hy^2 + hz^2)/3` over its half-extents.
 *
 * Each axis is independent and uniform over `[-h, h]`, whose second moment is
 * `h^2/3`; summing the three gives the whole. A degenerate box (one slot, or a
 * line of them) contributes zero on collapsed axes; a single member whose
 * bounds include visible geometry can still have nonzero modeled spread.
 */
function boxVariance(bounds: IAutoMovieFormationBounds): number {
  const x: number = (bounds.max.x - bounds.min.x) / 2;
  const y: number = (bounds.max.y - bounds.min.y) / 2;
  const z: number = (bounds.max.z - bounds.min.z) / 2;
  return (x * x + y * y + z * z) / 3;
}
