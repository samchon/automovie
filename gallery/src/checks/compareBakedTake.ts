import { SceneTrack } from "../scenes/SceneTrack";
import type { ITake } from "../takes/structures/ITake";

/** The values of one packed entry, in the order `SceneTrack` stores them. */
const COMPONENTS: readonly string[] = [
  "position.x", "position.y", "position.z",
  "rotation.x", "rotation.y", "rotation.z", "rotation.w",
];

/**
 * Compare a take read back from its baked bytes with the take that was
 * computed, whole: every placement, face, textile, water surface, spray,
 * attachment, replacement piece and time, whoever performs in it.
 *
 * No field is named, so a field added to a take is compared from its first
 * day. The bytes hold JSON beside the packed values, so an undefined field
 * equals an absent one and negative zero equals zero. The track's figures are
 * the take's own, which the bytes store once.
 *
 * @param take The computed take.
 * @param baked The take decoded from its baked bytes.
 * @returns Where the first difference is and both of its values, or null when
 *   the takes are equal.
 */
export function compareBakedTake(take: ITake, baked: ITake): string | null {
  const { track: computedTrack, ...computed } = take;
  const { track: storedTrack, ...stored } = baked;
  const { values: computedValues, figures: _computedFigures, ...computedLayout } = computedTrack;
  const { values: storedValues, figures: _storedFigures, ...storedLayout } = storedTrack;
  const found: string | null =
    difference("", computed, stored) ??
    difference("track", computedLayout, storedLayout) ??
    placementDifference(take, computedValues, storedValues);
  return found === null ? null : `the baked take differs from the computed take: ${found}`;
}

/** The first packed value that differs, named by its subject, part and frame. */
function placementDifference(
  take: ITake,
  computed: SceneTrack.Values,
  stored: SceneTrack.Values,
): string | null {
  if (computed.length !== stored.length)
    return `track.values holds ${stored.length} values, computed ${computed.length}`;
  const at: number = computed.findIndex((value: number, index: number): boolean => value !== stored[index]);
  if (at < 0) return null;
  const { orders, frames } = take.track;
  const width: number = computed.length / frames;
  const subjects: string[] = [...take.figures.map(({ subject }) => subject), ...take.props];
  let entry: number = Math.floor((at % width) / SceneTrack.STRIDE);
  let group: number = 0;
  while (entry >= orders[group]!.length) entry -= orders[group++]!.length;
  return (
    `${subjects[group]} ${orders[group]![entry]} ${COMPONENTS[at % SceneTrack.STRIDE]} ` +
    `at frame ${Math.floor(at / width)} is ${stored[at]}, computed ${computed[at]}`
  );
}

/** The first differing place below a path, by depth first. */
function difference(path: string, computed: unknown, stored: unknown): string | null {
  if (computed === stored) return null;
  if (typeof computed !== "object" || typeof stored !== "object" || computed === null || stored === null)
    return `${path} is ${describe(stored)}, computed ${describe(computed)}`;
  if (Array.isArray(computed) !== Array.isArray(stored))
    return `${path} is ${describe(stored)}, computed ${describe(computed)}`;
  if (Array.isArray(computed) && Array.isArray(stored)) {
    if (computed.length !== stored.length)
      return `${path} is ${describe(stored)}, computed ${describe(computed)}`;
    for (let index: number = 0; index < computed.length; ++index) {
      const a: unknown = computed[index];
      const b: unknown = stored[index];
      if (a === b) continue;
      const found: string | null = difference(`${path}[${label(a) ?? index}]`, a, b);
      if (found !== null) return found;
    }
    return null;
  }
  const a = computed as Readonly<Record<string, unknown>>;
  const b = stored as Readonly<Record<string, unknown>>;
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const found: string | null = difference(path === "" ? key : `${path}.${key}`, a[key], b[key]);
    if (found !== null) return found;
  }
  return null;
}

/** The subject an element describes, which names it better than its index. */
function label(element: unknown): string | null {
  return typeof element === "object" && element !== null && "subject" in element && typeof element.subject === "string"
    ? element.subject
    : null;
}

/** A value short enough for a report. */
function describe(value: unknown): string {
  if (value === undefined) return "absent";
  if (Array.isArray(value)) return `a list of ${value.length}`;
  if (typeof value === "object" && value !== null) return "an object";
  return typeof value === "string" ? JSON.stringify(value) : String(value);
}
