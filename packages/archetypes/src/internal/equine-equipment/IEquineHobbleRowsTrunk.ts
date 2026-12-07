import type { prepareBlendEquineStanceSupport } from "../equine-footing/prepareBlendEquineStanceSupport";

/**
 * One hobbled hop piece's trunk blends.
 */
export interface IEquineHobbleRowsTrunk {
  /** The blend from the piece's start to its end. */
  moving: ReturnType<typeof prepareBlendEquineStanceSupport>;

  /** A hind step's weight transfer before it lifts; none for the fores' hop. */
  loading: ReturnType<typeof prepareBlendEquineStanceSupport> | undefined;
}
