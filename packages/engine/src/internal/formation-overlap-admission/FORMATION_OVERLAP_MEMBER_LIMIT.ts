/**
 * Measure the first 4096 slots per unit; members beyond that prefix can overlap
 * without being sampled.
 */
export const FORMATION_OVERLAP_MEMBER_LIMIT: number = 4096;
