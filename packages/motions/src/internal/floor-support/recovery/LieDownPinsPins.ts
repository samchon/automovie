import { prepareLieDownFootPins } from "./prepareLieDownFootPins";

/*
 * The `plants` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * The pivot writer for the standing route.
 */
export type LieDownPinsPins = ReturnType<typeof prepareLieDownFootPins>;
