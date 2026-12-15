import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanLegAnkleSeam,
} from "@automovie/interface";

import { humanLegAnkleSeamLift } from "../../../internal/foot/leg-ankle-seam/humanLegAnkleSeamLift";
import { humanLegAnkleSeamResidual } from "../../../internal/foot/leg-ankle-seam/humanLegAnkleSeamResidual";
import { humanLegAnkleSeamRing } from "../../../internal/foot/leg-ankle-seam/humanLegAnkleSeamRing";

/**
 * The seam at the ankle: the foot owns the ring the leg starts from, and the
 * leg reads it. The ring is the last layer of the chain `foot.<side>`; it is
 * read at the leg's phases, in the leg's polar form about its own centre, as a
 * radius and a height off its plane at each phase.
 *
 * Owner: the foot. Neighbour: the leg. The leg depends on neither the ring's
 * height rule nor the foot's own phases, only on the ring's points.
 */
export namespace AutoMovieHumanLegAnkleSeam {
  /**
   * The foot's top ring, world.
   *
   * @param calibration Calibration holding the foot chains.
   * @param side The leg's side.
   * @returns The ring at the leg's phases, one point per phase.
   */
  export function ring(
    calibration: IAutoMovieHumanBodyCalibration,
    side: "left" | "right",
  ): AutoMovieVector3Tuple[] {
    return humanLegAnkleSeamRing(calibration, side);
  }

  /**
   * The ring's radius about a centre at each leg phase, less the leg law's own
   * radius there: the ring's difference from the law.
   *
   * @param ring The ring in the section plane, canonical, `[x, z]`.
   * @param centre The law's own centre at the ring.
   * @param radii The law's radii at the leg's phases.
   */
  export function residual(
    ring: IAutoMovieHumanLegAnkleSeam.ResidualRing,
    centre: IAutoMovieHumanLegAnkleSeam.ResidualCentre,
    radii: readonly number[],
  ): number[] {
    return humanLegAnkleSeamResidual(ring, centre, radii);
  }

  /**
   * A ring's height off its plane at each canonical phase, read off its
   * nearest edge.
   *
   * @param ring The ring in the plane, `[x, z]`.
   * @param centre The centre the phases are read about.
   * @param world The ring's world points, one per ring point.
   * @param level Height of the plane.
   */
  export function lift(
    ring: IAutoMovieHumanLegAnkleSeam.LiftRing,
    centre: IAutoMovieHumanLegAnkleSeam.LiftCentre,
    world: readonly AutoMovieVector3Tuple[],
    level: number,
  ): number[] {
    return humanLegAnkleSeamLift(ring, centre, world, level);
  }
}
