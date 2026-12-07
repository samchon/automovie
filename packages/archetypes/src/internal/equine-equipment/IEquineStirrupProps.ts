import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IQuadrupedAttachmentsBarrel } from "../quadruped-equipment/IQuadrupedAttachmentsBarrel";

import type { IEquineStirrupSection } from "./IEquineStirrupSection";

/*
 * The stirrup's material inputs, measured in its neutral equid frame.
 */
/**
 * Tread and suspension geometry for one side.
 */
export interface IEquineStirrupProps {
  /**
   * Named side; the rig's left is model +X.
   */
  side: "left" | "right";
  /**
   * Centre of the tread's bearing top, model metres.
   */
  tread: IAutoMovieVector3;
  /**
   * Width across the unobstructed flat tread, metres.
   */
  width: number;
  /**
   * Authored drop from the saddle top to this tread, metres.
   */
  drop: number;
  /**
   * The least and the greatest drop the leather adjusts to, metres; `drop`
   * lies between them.
   */
  leathers: readonly [number, number];
  /**
   * Saddle box side's absolute x and its thickness midpoint y.
   */
  saddle: IEquineStirrupSection;
  /**
   * The trunk's barrel, metres, whose oval section the leather passes
   * outside.
   */
  barrel: IQuadrupedAttachmentsBarrel;
  /**
   * Saddle leather colour.
   */
  color: string;
}
