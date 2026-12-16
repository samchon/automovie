/**
 * Check the dispatch result before taking a single row or transferring buffers.
 * A fit can explicitly return null for an unavailable field. Every requested
 * sample must have a result, even if its displacement arrays are empty.
 */
export function checkHumanSkinContactBatch<T>(
  type: "fit-regions" | "sample-wave",
  count: number,
  results: T[],
): T[] {
  if (!Array.isArray(results) || results.length !== count)
    throw new Error(`Expected ${count} ${type} results.`);
  for (let i: number = 0; i < count; ++i)
    if (results[i] === undefined || (type === "sample-wave" && results[i] === null))
      throw new Error(`Missing ${type} result at index ${i}.`);
  return results;
}
