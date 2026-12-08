import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanAuditHeldSole } from "./IHumanAuditHeldSole";
import type { Local } from "./Local";

export interface IPlant {
  /**
   * Whether it holds a film second.
   */
  holds: (t: number) => boolean;

  /**
   * What it bears on.
   */
  support: IAutoMovieMotionHumanContactWindow.ISupport;

  /**
   * A point in the support's frame.
   */
  local: Local;

  /**
   * The action and the foot, for the reading's name.
   */
  where: string;

  /** Whether the window forbids translation of its selected point. */
  slip: boolean;

  /**
   * The foot's contact on the displayed bones of an instant.
   */
  held: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanAuditHeldSole;
}
