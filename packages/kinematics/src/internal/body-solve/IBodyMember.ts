import type { AutoMovieHumanLimb, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { prepareAdditions } from "../human-layers/prepareAdditions";
import type { IRig } from "../performance/retainedRigs";
import type { IBodyMaterial } from "./IBodyMaterial";
import type { IBodySupports } from "./IBodySupports";
import type { IBodyTerms } from "./IBodyTerms";

/** One performer whose whole body is solved, alone or with those it is joined to. */
export interface IBodyMember {
  readonly id: string;
  readonly rig: IRig;
  readonly contacts: readonly Reader.IContact[];
  readonly supports: IBodySupports;
  /** What the performer's layers add, null without one. */
  readonly added: Pick<prepareAdditions.IOutput, "at"> | null;
  /** The measured body, null for one without a measure. */
  material(): IBodyMaterial | null;
  /** Whether a limb travels in joint angles at an instant. */
  loose(limb: AutoMovieHumanLimb, instant: Reader.IInstant): boolean;
  /** The terms on which a limb keeps its goal at an instant, null without any. */
  terms(limb: AutoMovieHumanLimb, instant: Reader.IInstant): IBodyTerms | null;
  /** The reference at an instant, null where it has no pose. */
  read(instant: Reader.IInstant): Reader.ISubject | null;
}
