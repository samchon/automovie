/**
 * Prefer the earliest pending sibling. A horizon can fall back to the first
 * placing sibling, observed on the same pass. Completed parts leave the set.
 */
export function firstOpenSchedulePart<
  Part extends { status: "pending" | "placing" | "placed" },
>(
  bucket: ReadonlySet<Part> | undefined,
  allowPlacing: boolean = false,
): Part | undefined {
  if (bucket === undefined) return undefined;
  let placing: Part | undefined;
  for (const part of bucket) {
    const status: Part["status"] = part.status;
    if (status === "pending") return part;
    if (allowPlacing && status === "placing") placing ??= part;
  }
  return placing;
}
