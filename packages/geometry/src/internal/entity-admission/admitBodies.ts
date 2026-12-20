import type { IAutoMovieLinkBody } from "@automovie/interface";

export function admitBodies<Link extends string>(
  bodies: readonly IAutoMovieLinkBody<Link>[],
  links: ReadonlyMap<Link, number>,
): void {
  const owners: Set<Link> = new Set();
  const parts: Set<string> = new Set();
  for (const body of bodies) {
    const { link } = body;
    if (!links.has(link))
      throw new RangeError(`A body names no link ${link}`);
    if (owners.has(link))
      throw new RangeError(`Link ${link} has two bodies`);
    if (body.body === null) {
      if (body.inertia !== undefined || body.principal !== undefined)
        throw new RangeError(`Driven link ${link} has no independent inertia`);
    } else if (!body.body || !(body.body.mass > 0 && Number.isFinite(body.body.mass)))
      throw new RangeError(`Invalid dynamic mass on ${link}`);
    owners.add(link);
    for (const part of body.parts) {
      if (parts.has(part)) throw new RangeError(`Part ${part} rides two links`);
      parts.add(part);
    }
  }
}
