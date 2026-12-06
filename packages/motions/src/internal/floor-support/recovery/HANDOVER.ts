/**
 * The share of a rise's release, at its end, over which each arm is handed
 * over from its fitted trajectory to the hanging arm: the release's last 30%,
 * where the trajectory's target has come to the hanging hand. Measured on the
 * office take: handed over at 30% or 50% of the release, no hand comes nearer
 * either thigh than before, with the smaller frame-to-frame steps at 30%;
 * handed over across the whole release, the hanging arm (held in the trunk's
 * frame while the trunk is still pitched) carries the hands 33-66 mm into the
 * thighs.
 */
export const HANDOVER: number = 0.3;
