import type { IAutoMovieDestructibleTrait } from "./IAutoMovieDestructibleTrait";

/**
 * Declarative profile capabilities; every variant is data, never code.
 *
 * Discriminated on kind. validateProfileCapabilities, called by validateModel
 * and production design admission, checks at most one trait of each kind and
 * each variant's ranges. Locomotion remains the profile's gaits field. Seating
 * and payload are not traits: an entity declares them as slots with roles,
 * capacity and load (`IAutoMovieMotionSlot.ISlot`), which the occupancy ledger
 * admits.
 */
export type IAutoMovieProfileTrait = IAutoMovieDestructibleTrait;
