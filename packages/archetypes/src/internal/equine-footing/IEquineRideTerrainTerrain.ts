import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { EquineFootworkLimbGoal } from "./EquineFootworkLimbGoal";
import type { IEquineFootworkPlan } from "./IEquineFootworkPlan";

/*
 * A quadruped ride's techniques and terrain, prepared once for its route: the
 * admitted equine footwork, the authored footing, each hoof's foothold kept
 * clear of the footing's concave edges by its own pastern (`QuadrupedCorner`),
 * each hoof's goal under the techniques (`EquineFootwork.prepareLimbGoal`), and the
 * tail carried over the footing a bank technique meets (`QuadrupedTail`).
 */
/**
 * The prepared techniques and terrain of one ride.
 */
export interface IEquineRideTerrainTerrain<
  Id extends string,
  D extends string,
> {
  /**
   * The admitted equine footwork.
   */
  footwork: IEquineFootworkPlan;
  /**
   * The authored footing, absent on level ground.
   */
  ground: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined;
  /**
   * Each hoof's foothold mover, clear of the footing's concave edges by its
   * pastern.
   */
  clear: Readonly<
    Record<
      AutoMovieArchetypeQuadrupedBody.Limb,
      (point: IAutoMovieVector3) => IAutoMovieVector3
    >
  >;
  /**
   * Each hoof's goal at a film second under the techniques, from its gait's
   * goal in the body's placement.
   */
  goal: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineFootworkLimbGoal>
  >;
  /**
   * A posed model with its tail carried over the footing, when a bank
   * technique meets a face.
   */
  tail: (
    model: AutoMovieArchetype<Id, D>,
    placement: IAutoMovieTransform,
  ) => AutoMovieArchetype<Id, D>;
}
