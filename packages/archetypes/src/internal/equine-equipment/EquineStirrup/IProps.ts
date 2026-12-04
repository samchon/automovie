import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IBarrel } from "../../quadruped-equipment/QuadrupedAttachments";

import type { ISection } from "./ISection";

/*
 * The stirrup's material inputs, measured in its neutral equid frame.
 */
/**
 * Tread and suspension geometry for one side.
 */
export interface IProps {
  /*
   * Named side; the rig's left is model +X.
   */
  side: "left" | "right";
  /*
   * Centre of the tread's bearing top, model metres.
   */
  tread: IAutoMovieVector3;
  /*
   * Width across the unobstructed flat tread, metres.
   */
  width: number;
  /*
   * Authored drop from the saddle top to this tread, metres.
   */
  drop: number;
  /*
   * Saddle box side's absolute x and its thickness midpoint y.
   */
  saddle: ISection;
  /*
   * The trunk's barrel, metres, whose oval section the leather passes
   * outside.
   */
  barrel: IBarrel;
  /*
   * Saddle leather colour.
   */
  color: string;
}
