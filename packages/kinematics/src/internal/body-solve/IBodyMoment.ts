import type { IBodyCentre } from "./IBodyCentre";
import type { IBodySource } from "./IBodySource";

/** One instant of the reference that the bodies must be able to show. */
export interface IBodyMoment {
  readonly time: number;
  /** Whether something begins, ends or jumps here. */
  readonly event: boolean;
  /** Whether this is the left limit of its time. */
  readonly left: boolean;
  /**
   * For each actor the change that takes the reference here back to the left
   * limit of the same time, null where one change serves both.
   */
  readonly jumps: readonly (Float64Array | null)[];
  readonly sources: readonly IBodySource[];
  /** The freedoms that its holds read, by name. */
  readonly free: readonly string[];
  /** For each actor the mass centre over its feet, null in flight and for one that asks for nothing here. */
  readonly centres: readonly (IBodyCentre | null)[];
  /** The limit of each share. */
  readonly names: readonly string[];
  /** Show the reference changed, one change for each actor. */
  move(changes: readonly Float64Array[]): void;
  /**
   * Take the rates of the changes along, read the mass centres under both, and
   * bring the held limbs the rest of the way to their places, as playback does.
   *
   * @returns Whether a limb was off by what film shows.
   */
  follow(changes: readonly Float64Array[], rates: readonly Float64Array[]): boolean;
  /**
   * The share of what film and range checks admit that each limit takes at the
   * pose shown. One is the limit.
   */
  shares(): Float64Array;
  /** How many of the shares above one belong to limits that read the rate of the change. */
  hurried(): number;
  /** Watch the parts that may come to touch at the pose shown. */
  approach(): void;
  /** Watch the parts that touch at the pose shown, and tell whether one was not watched. */
  touch(): boolean;
}
