/**
 * The admitted full-turn alias of an angle nearest the axis's reference, null
 * where none is inside, undefined where its turn index is unrepresentable.
 */
export type IBilinearLift = (angle: number) => number | null | undefined;
