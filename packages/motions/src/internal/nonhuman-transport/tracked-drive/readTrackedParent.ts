import type { ITrackedLink } from "./ITrackedLink";

/**
 * A link's parent link.
 *
 * @returns The parent, or undefined for a root or an absent link.
 */
export function readTrackedParent<Link extends string>(
  link: ITrackedLink<Link> | undefined,
  links: ReadonlyMap<Link, ITrackedLink<Link>>,
): ITrackedLink<Link> | undefined {
  const parent: Link | null | undefined = link?.bone.parent;
  return parent === null || parent === undefined
    ? undefined
    : links.get(parent);
}
