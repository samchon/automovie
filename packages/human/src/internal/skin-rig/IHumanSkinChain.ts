import type {
  IAutoMovieSkinFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanHelper } from "./IHumanHelper";

/**
 * Links that carry one soft part, such as a trunk, a beard or a wing, stated as data.
 *
 * The links may branch. The part takes its weights from their straight pieces by the heat of a
 * bone, as the skin of the body does.
 */
export interface IHumanSkinChain {
  /** Name by which a piece asks for the chain. */
  readonly name: string;

  /**
   * The links, each after the one that carries it. The first hangs from a link of the skeleton.
   *
   * @minItems 1
   */
  readonly links: readonly IHumanHelper[];

  /**
   * Free end of each last link, by its name, in the space of the skin at rest, metres. A link
   * without an end and without a link on it counts by its joint alone.
   */
  readonly ends?: Readonly<Record<string, IAutoMovieVector3>>;

  /** What each channel does to the links at full weight. An action is a channel. */
  readonly motions: readonly IHumanChannelMotion[];

  /** A floor on which the links lie. Without it nothing stops them but their ranges. */
  readonly floor?: IAutoMovieSkinFloor;

  /**
   * Thickness of the part, metres. A wave of the strain as long as this keeps half its height.
   *
   * @exclusiveMinimum 0
   */
  readonly thickness: number;
}
