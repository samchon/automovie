import type {
  IAutoMovieMotionHumanFormation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AssignRule as HumanFormationAssignRule } from "./AssignRule";

/**
 * A formation prepared for reading: its frame laid once, then its frame and
 * slots read at any film second in closed form.
 */
export interface IPrepared {
  /**
   * The formation.
   */
  formation: IAutoMovieMotionHumanFormation;

  /**
   * The film second the formation's frame comes to rest: a path frame's stop,
   * a trajectory's last sample; null for a fixed frame, which never moves, and
   * for a guide frame, whose guide's rest only the performance knows.
   */
  end: number | null;

  /**
   * The formation's frame at a film second: its origin and heading.
   *
   * @param t Film seconds.
   * @param read Reads the guide's placed root, for a guide frame.
   * @returns The origin, world metres, and the heading, degrees.
   * @throws {AutoMovieMotionHumanRefusal} When a guide frame is read without a reader.
   */
  frame(
    t: number,
    read?: IAutoMovieMotionHumanFormation.Reader,
  ): IAutoMovieMotionHumanFormation.IFrameResult;

  /**
   * One slot's reader: its local place laid once, then moved into the frame at
   * a film second.
   *
   * @param index The slot.
   * @returns The slot at film seconds `t`; `read` reads the guide's placed
   * root, for a guide frame.
   * @throws {RangeError} When the slot lies outside the formation.
   */
  slot(
    index: number,
  ): (
    t: number,
    read?: IAutoMovieMotionHumanFormation.Reader,
  ) => IAutoMovieMotionHumanFormation.ISlot;

  /**
   * A slot's way's reader, between two film seconds, sampled every `step`
   * seconds and at both ends: the samples a march's `via` or a timed
   * trajectory (`AutoMovieArchetypeTrajectory.timed`) takes.
   *
   * @param index The slot.
   * @returns The samples in time order from the first film second `start` to
   * the last, `end`, after it; `step` is seconds between samples, `SAMPLE`
   * when absent; `read` reads the guide's placed root, for a guide frame.
   * @throws {RangeError} When the slot lies outside the formation.
   */
  path(
    index: number,
  ): (
    start: number,
    end: number,
    step?: number,
    read?: IAutoMovieMotionHumanFormation.Reader,
  ) => IAutoMovieMotionHumanFormation.ISample[];

  /**
   * Which slot each member takes, read at a film second: in member order, or
   * the assignment of least total distance from where the members stand to the
   * slots (Kuhn's Hungarian method, the engine's `assignMinimumCost`).
   *
   * @param members Where each member stands, world metres.
   * @param rule `order` keeps member order; `nearest` minimises the total
   * distance.
   * @returns The slot of each member at film seconds `t`; `read` reads the
   * guide's placed root, for a guide frame.
   * @throws {AutoMovieMotionHumanRefusal} When there are more members than slots.
   */
  assign(
    members: readonly IAutoMovieVector3[],
    rule: HumanFormationAssignRule,
  ): (
    t: number,
    read?: IAutoMovieMotionHumanFormation.Reader,
  ) => number[];
}
