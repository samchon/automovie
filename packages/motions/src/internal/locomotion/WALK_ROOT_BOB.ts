/**
 * The pelvis's rise and fall about its mean twice a stride at the reference
 * hip and the gait's full step, metres: 2.5 cm, half the 4 to 5 cm vertical
 * excursion of the centre of mass (Perry and Burnfield). A shorter step
 * scales it by the inverted pendulum's excursion (`walkRoot`).
 */
export const WALK_ROOT_BOB: number = 0.025;
