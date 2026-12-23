/**
 * Rounded operations behind a coordinate that an author computed through
 * nested frames.
 *
 * Eight frames stand between a corner and the world in a deep declaration, for
 * example corner, part, model, furniture, room, storey, building and site. Each
 * costs three products, three sums, one rounding of its own matrix entry and one
 * of its input.
 */
export const NESTED_COORDINATE_OPERATIONS: number = 64;
