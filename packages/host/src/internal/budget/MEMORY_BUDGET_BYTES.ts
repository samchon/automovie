/**
 * The most memory one piece of data may take in this process, in bytes.
 *
 * Half of the memory that the process could still take when it started. The
 * browser and FFmpeg run beside it and need the other half. The factor is a
 * choice; no measurement gave it. The value stays the same while the process
 * runs, so that two requests for the same work have the same limit.
 */
export const MEMORY_BUDGET_BYTES: number = Math.floor(
  process.availableMemory() / 2,
);
