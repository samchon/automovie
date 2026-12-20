import type { IAutoMovieLinkBodyDriven } from "./IAutoMovieLinkBodyDriven";
import type { IAutoMovieLinkBodyDynamic } from "./IAutoMovieLinkBodyDynamic";

/**
 * A link's geometry and its independent mass properties, when present.
 *
 * Both variants carry their parts and colliders in the link frame. A link
 * omitted from the entity's bodies carries no geometry of its own.
 */
export type IAutoMovieLinkBody<Link extends string = string> =
  | IAutoMovieLinkBodyDynamic<Link>
  | IAutoMovieLinkBodyDriven<Link>;
