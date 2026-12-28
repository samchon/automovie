import { createPositionsDigester } from "./createPositionsDigester";

/**
 * Digest where the records of one declaration stand, each by its path and its source position.
 * Shared across sessions so the empty-positions digest is encoded at most once on demand.
 */
export const digestPositions = createPositionsDigester();
