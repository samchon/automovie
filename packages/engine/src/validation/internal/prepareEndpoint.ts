import type { IEndpointDomain } from "../../internal/affordance-admission/IEndpointDomain";

/*
 * Refuse values outside the legal domain's forward image, recover its exact
 * bounds, or leave an interior request to inversion.
 */
export function prepareEndpoint(
  forward: (leader: number) => number,
  domain: IEndpointDomain,
  direction: number,
): (follower: number) => number | null | undefined {
  const bounds: { bound: number; image: number; sign: number }[] = [];
  for (const [bound, sign] of [
    [domain.minimum, -1],
    [domain.maximum, 1],
  ] as const) {
    if (bound !== null) bounds.push({ bound, image: forward(bound), sign });
  }
  return (follower) => {
    for (const { bound, image, sign } of bounds) {
      // A bound whose forward image overflowed binary64 cannot bracket a request.
      if (Math.abs(image) === Infinity) return null;
      if (direction * sign * (follower - image) > 0) return null;
      if (follower === image) return bound;
    }
    return undefined;
  };
}
