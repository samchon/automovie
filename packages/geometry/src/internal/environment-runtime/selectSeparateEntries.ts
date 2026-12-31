import type { IEnvironmentInput } from "./IEnvironmentInput";
import { circularEntries } from "./circularEntries";
import { joinsOtherEntries } from "./joinsOtherEntries";
import { stationPathKey } from "./stationPathKey";

/**
 * The entries of a joined layout that each stand as they would without the others.
 *
 * The answer depends on the present input alone, so a new layout and an edited one
 * choose the same coordinates for the same entry. `unmatched` holds the sampled poses that
 * no single entry can take up.
 */
export function selectSeparateEntries(
  input: Pick<IEnvironmentInput, "source" | "parts" | "kinds">,
  unmatched: ReadonlyMap<string, IEnvironmentInput.IPosture>,
): ReadonlySet<string> {
  const { source, parts, kinds } = input;
  const reached = new Set<string>();
  for (const name of unmatched.keys()) reached.add(ownerOf(name));
  // The leaves of an installed opening answer to the controls of the part.
  for (const { path, openingJoints } of parts ?? [])
    if (openingJoints) reached.add(ownerOf(stationPathKey([source.id, ...path])));
  // A ground is graded and planted around its mouths.
  const cut = new Set<string>();
  for (const { hostId } of source.openings ?? []) if (hostId) cut.add(hostId);
  const circular = circularEntries(input);
  const seen = new Set<string>();
  const out = new Set<string>();
  for (const entry of source.entries) {
    const { id, content } = entry;
    if (!id.trim() || seen.has(id)) continue;
    seen.add(id);
    const owner: string = stationPathKey([source.id, id]);
    if (kinds?.has(content.type) || circular.has(id) || reached.has(owner) || joinsOtherEntries(entry) ||
      (content.type === "terrain" && (cut.has(id) || cut.has(owner)))) continue;
    out.add(id);
  }
  return out;
}

/** The qualified name of the entry at which a longer qualified name starts. */
function ownerOf(name: string): string {
  const end: number = name.indexOf("/", name.indexOf("/") + 1);
  return end < 0 ? name : name.slice(0, end);
}
