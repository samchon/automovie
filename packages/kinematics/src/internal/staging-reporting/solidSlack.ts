// The contact depth and the admissible miss each receive half of the
// clearance tolerance. Measurement and movement ranking use the same share.
export function solidSlack(allowed: number): number {
  return allowed / 2;
}
