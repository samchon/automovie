import type { IQuadrupedBarrelSection } from "../quadruped-anatomy/IQuadrupedBarrelSection";
import type { IEquineStirrupSection } from "./IEquineStirrupSection";

/**
 * The ends and barrel section of a stirrup leather's exterior route.
 */
export interface IEquineStirrupOutsideProps {
  /** The route's start at the saddle bar, relative to the barrel axis. */
  start: IEquineStirrupSection;

  /** The route's end at the iron's lower eye rail, relative to the axis. */
  end: IEquineStirrupSection;

  /** The barrel's cross-section the leather passes outside. */
  section: IQuadrupedBarrelSection;
}
