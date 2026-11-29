import { AutoMovieHumanConicLoft as H } from "./AutoMovieHumanConicLoft";
import { AutoMovieHumanCourseRuns as Runs } from "./AutoMovieHumanCourseRuns";
import {
  AutoMovieHumanMaterialCourse as Material,
} from "./AutoMovieHumanMaterialCourse";
import { AutoMovieHumanF1TrunkLength as Trunk } from "./AutoMovieHumanF1TrunkLength";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Placement,
  IAutoMovieViewAxis,
} from "@automovie/interface";

/**
 * How a person's segment lengths enter the native path's families: through each family's course, never through its stations.
 *
 * The person's chain moves the joint centres (`AutoMovieHumanF1SegmentLengths.chain`) and the assembly places every course's centres on
 * it. A family then keeps the reference's knots, tips, relief windows, rails, sites and scale profiles as stations of one material
 * coordinate, and its course is the placed course read through the material map of its runs (`AutoMovieHumanMaterialCourse`): the run
 * between two joint centres stretches with its bone and the next run translates. At f1's own lengths every map is the shared identity
 * and every course is the placed course object itself.
 */
export namespace AutoMovieHumanF1NativeCourse {
  /**
   * A family's course at the person in the reference's material stations.
   *
   * @param prior The reference family, whose course defines the material stations.
   * @param placed The same family placed on the person's chain: its centres at the person, its turns' half lengths keeping their set-backs.
   * @param hold The root its host owns (`AutoMovieHumanMaterialCourse.IHold`); absent, the first run stretches from its first centre.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The placed course composed with the twice differentiable material map of its runs; a length changes the course alone.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One map and one composition.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No knot, window or site is mapped; refusals of the map and the course are passed on.
   * @evidence contracts/development/implementation.md#efficient-algorithms Two course preparations and one small tridiagonal solve per family.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Unchanged runs borrow the placed course itself.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned course retains the placed course and its map.
   * @evidence contracts/development/common.md#meaningful-documentation Names both families' roles and the identity case.
   */
  export function create(prior: IAutoMovieHumanConicLoft.IFamily, placed: IAutoMovieHumanConicLoft.IFamily, hold?: Material.IHold): IAutoMovieViewAxis.IAxis {
    return Material.create(H.axis(placed), Material.map(prior, placed, hold));
  }

  /**
   * Whether a family's runs at the person are the reference's, number for number: its course is then the placed course itself.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The material map of equal runs is the one shared identity object.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One identity comparison.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No tolerance: a run that differs in its last bit is a changed run.
   * @evidence contracts/development/implementation.md#efficient-algorithms Two course preparations, no course object is built.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure predicate coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing.
   * @evidence contracts/development/common.md#meaningful-documentation States what unchanged means.
   */
  export function unchanged(prior: IAutoMovieHumanConicLoft.IFamily, placed: IAutoMovieHumanConicLoft.IFamily): boolean {
    return Material.map(prior, placed) === Runs.identity;
  }

  /**
   * The trunk's course at the person in f1's material stations: the placed straight course read through the trunk's own map
   * (`AutoMovieHumanF1TrunkLength.map`), which stretches the trunk between the hip centres and suprasternale as its landmarks covary, the
   * neck from suprasternale to the side of the head's underside, and translates the head above it. The neck's oblique top is the trunk's
   * reliefs (`AutoMovieHumanF1TrunkLength.reliefs`).
   *
   * @param placed The trunk family placed on the person's chain.
   * @param frames The person's segment frames.
   * @returns The course in material stations; the placed course itself at f1's trunk.
   */
  export function trunk(placed: IAutoMovieHumanConicLoft.IFamily, frames: IAutoMovieHumanF1Placement.IFrames): IAutoMovieViewAxis.IAxis {
    return Material.create(
      H.axis(placed),
      Trunk.map(frames, placed.centres[1]! as [number, number, number]),
    );
  }
}
