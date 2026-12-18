/**
 * The share of the turn each joint of an aimed chain takes, from its root.
 *
 * ozz-animation 744eb9d99f, `samples/look_at/sample_look_at.cc`: every joint
 * takes `joint_weight_`, 0.35, of the turn that the joints beyond it left, and
 * the last ancestor takes all that remains, so the target is reached.
 *
 * @param joints The number of joints in the chain.
 */
export function aimChainWeights(joints: number): number[] {
  return Array.from({ length: joints }, (_: unknown, joint: number): number =>
    joint === 0 ? 1 : 0.35,
  );
}
