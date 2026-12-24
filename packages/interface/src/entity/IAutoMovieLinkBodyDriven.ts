import type { IAutoMovieLinkBodyDynamic } from "./IAutoMovieLinkBodyDynamic";

/**
 * Geometry driven by its link with zero independent mass.
 *
 * Preserve the declared colliders for contact and clearance. A declared
 * zero mass contribution can produce this variant. Missing measurements
 * cannot. Refuse requests for an independent dynamic response.
 */
export interface IAutoMovieLinkBodyDriven<
  Link extends string = string,
> extends Pick<IAutoMovieLinkBodyDynamic<Link>, "link" | "shapes" | "parts"> {
  /** This link contributes no mass or inertia of its own. */
  body: null;
  inertia?: never;
  principal?: never;
}
