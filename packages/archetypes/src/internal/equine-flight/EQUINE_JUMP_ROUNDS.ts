/**
 * Rounds in which the ride measures its flown body over the obstacles and
 * adjusts the held flight: a shortfall extends it, a surplus shortens it by
 * half, so the closed form's flight, read with untucked fores at one held
 * instant, settles on the least clearing flight of the displayed tucked body.
 * A flight still short after them refuses.
 */
export const EQUINE_JUMP_ROUNDS: number = 10;
