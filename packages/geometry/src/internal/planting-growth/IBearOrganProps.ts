import type {
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingOrgan,
} from "@automovie/interface";

/** One organ and the grown limb that bears it. */
export interface IBearOrganProps {
  /** The organ. */
  organ: IAutoMoviePlantingOrgan;

  /** The recipe's seed. */
  seed: number;

  /** The limb's id, which the organs take theirs from. */
  limb: string;

  /** The seed key of this organ on this limb. */
  key: number;

  /** The limb's straight branches, each from the end of the one before. */
  branches: readonly IAutoMoviePlantingBranch[];

  /** How many the limb bears, spread evenly over its length. */
  count: number;
}
