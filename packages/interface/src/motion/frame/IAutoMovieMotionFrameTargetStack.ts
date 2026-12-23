import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";

/**
 * A hand layer relative to a body site, along the displayed chest's up axis.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetStack {
  type: "place";
  name: "stack";
  side: AutoMovieHumanSide;
  entity?: string;
  /** Body site anchoring the stack. */
  site: string;
  /** Direction of the contact normal along the chest axis. */
  facing: "up" | "down";
  /** Signed vertical displacement in hand breadths. */
  breadths: number;
  /** Signed vertical displacement in measured palm thicknesses. */
  thicknesses: number;
  /**
   * Place the stack ahead of the trunk at level forearm reach. The height
   * travels this fraction from the anchor to the pelvis. Omit to keep the
   * site as the stack origin.
   *
   * @minimum 0
   * @maximum 1
   */
  level?: number;
}
