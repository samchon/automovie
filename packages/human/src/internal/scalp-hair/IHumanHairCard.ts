import type { IHumanHairGroup } from "./IHumanHairGroup";

/** One strip laid over the hairs of a group, before its rows are chosen. */
export interface IHumanHairCard {
  readonly group: IHumanHairGroup;

  /** Vertices across, two for a flat strip and three for an arched one. */
  readonly columns: number;

  /** Rail vertices at every station of the leader, row by row, figure metres. */
  readonly rails: Float64Array;

  /** Place of every station along the strip, from zero at the root to one. */
  readonly along: Float64Array;

  /** Stations kept in the mesh, in order. */
  readonly rows: readonly number[];

  /**
   * The members on the strip, hair by hair and three numbers a station: across
   * from minus one to one, along from zero to one, and out of it in metres.
   */
  readonly paths: Float64Array;

  /** Length along the middle, metres. */
  readonly length: number;

  /** Greatest width, metres. */
  readonly width: number;
}
