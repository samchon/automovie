/*
 * Share of the nonzero envelope heat loss carried by thermal bridges.
 *
 * Both losses carry the same air-temperature difference, which can carry a
 * finite product past binary64 and leave the quotient as an infinity over an
 * infinity. In that case the share is read from the two conductances alone,
 * each divided by the larger magnitude so that their sum stays in range. A
 * conductance sum that itself passed binary64 is already an infinity and is not
 * recovered here.
 */
export function bridgeShare(
  fabric: number,
  bridge: number,
  delta: number,
): number {
  const heatLoss: number = (fabric + bridge) * delta;
  const bridgeLoss: number = bridge * delta;
  if (Math.abs(heatLoss) !== Infinity && Math.abs(bridgeLoss) !== Infinity)
    return bridgeLoss / heatLoss;
  const larger: number = Math.max(Math.abs(fabric), Math.abs(bridge));
  return bridge / larger / (fabric / larger + bridge / larger);
}
