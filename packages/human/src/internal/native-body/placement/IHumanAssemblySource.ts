import type { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";
import type { IHumanNeutralAssembly } from "./IHumanNeutralAssembly";

/** Measured families before burying the arm root, with their own port rails. */
export interface IHumanAssemblySource<Ear = IHumanNeutralAssembly["body"]["ear"]> {
  readonly reference: Omit<IHumanNeutralAssembly, "body"> & {
    readonly body: Omit<IHumanNeutralAssembly["body"], "ear"> & { readonly ear: Ear };
  };
  /** Additional proximal section and axial burial, in millimetres. */
  readonly armRoot: AutoMovieHumanRootMerge.IRoot;
  /** Periodic offsets from the first exposed arm station, in each side's phase order. */
  readonly armRailsMm: readonly [readonly number[], readonly number[]];
  /** Periodic offsets from the first nose station, in millimetres. */
  readonly noseRailsMm: readonly number[];
}
