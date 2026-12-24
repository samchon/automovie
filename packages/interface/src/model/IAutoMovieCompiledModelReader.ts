import type { IAutoMovieArchetypeError } from "../errors/IAutoMovieArchetypeError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieArticulationSite } from "./IAutoMovieArticulationSite";
import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";
import type { IAutoMovieCompiledModelPose } from "./IAutoMovieCompiledModelPose";
import type { IAutoMovieModelPart } from "./IAutoMovieModelPart";

/**
 * Reads one compiled model at any joint values. Prepare it once per model.
 *
 * @template Id The model's joint and site ids.
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieCompiledModelReader<
  Id extends string = string,
  Dimension extends string = string,
> {
  /**
   * Set the joints.
   *
   * @param state The value of each joint that is set: degrees for a turning
   *   kind, metres for a sliding one. A joint left out is at rest, unless it
   *   follows another. A follower may be set only when its coupling is
   *   reversible. An empty state is the model at rest.
   * @returns The pose, or the first finding on the state.
   */
  pose(
    state: Partial<Record<Id, number>>,
  ): IAutoMovieResult<
    IAutoMovieCompiledModelPose<Id>,
    IAutoMovieArchetypeError,
    null
  >;

  /**
   * Read one joint or site without the parts.
   *
   * @param pose The pose whose joint or site a state that cannot be read answers with.
   * @returns The reader, or undefined for a model with lines, which needs its
   *   whole pose.
   */
  site(
    pose: IAutoMovieCompiledModelPose<Id>,
  ):
    | IAutoMovieArticulationSite<Readonly<Partial<Record<string, number>>>>
    | undefined;

  /**
   * Replace the rest parts, as a rig that carries the model places them.
   *
   * @param parts The same parts in the same order, in the model's space.
   * @param frames The frame of each joint and site, in their order. Absent, one
   *   with a `materialPart` follows that part and the others stay.
   * @returns The model at rest in that pose, its lines laid again.
   * @throws {Error} If the frames do not match the joints and sites, or a line
   *   cannot be laid.
   */
  carry(
    parts: readonly IAutoMovieModelPart[],
    frames?: readonly IAutoMovieTransform[],
  ): IAutoMovieCompiledModel<Id, Dimension>;
}
