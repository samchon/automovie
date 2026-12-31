import type { IArchetypeMigrationEntry } from "./IArchetypeMigrationEntry";

/** Template groups with a comparison or a pending prerequisite. */
const groups = {
  Runner: ["Rickshaw", "Gurney"],
  Drive: ["Umbrella", "Bicycle", "RowingMachine"],
  Skin: ["Shrub", "Tent"],
  Growth: ["Tree", "Fish", "Flower", "Squid", "Jellyfish"],
  Shell: ["Cello", "Violin"],
  Leaves: ["Panel", "Door", "Window"],
  Rotor: ["WheelModule"],
  KeyField: ["UprightPiano"],
} as const;

// The template prerequisite and the comparison of the stock subjects are separate findings.
const pending: Record<keyof typeof groups, readonly number[]> = {
  Runner: [8843],
  Drive: [8840, 9015],
  Skin: [8841, 9016],
  Growth: [8842, 9017],
  Shell: [8845, 9018],
  Leaves: [8845, 9019],
  Rotor: [8845, 9020],
  KeyField: [8845, 9021],
};

/** One row per subject across its historical and current calls. */
export function subjectRoutes(inventory: readonly IArchetypeMigrationEntry[]) {
  const subjects = new Map<string, IArchetypeMigrationEntry[]>();
  for (const row of inventory) {
    if (
      row.package !== "archetypes" ||
      row.module.startsWith("primitives/")
    )
      continue;
    const key = row.module + "#" + row.exportName;
    const calls = subjects.get(key) ?? [];
    calls.push(row);
    subjects.set(key, calls);
  }
  return Array.from(subjects, ([id, calls]) => {
    const subject = calls[0]!.exportName.replace(/^AutoMovieArchetype/, "");
    const template = (Object.keys(groups) as (keyof typeof groups)[]).find(
      (name) => groups[name].some((member) => member === subject),
    );
    return {
      id,
      template: template ?? null,
      action: template ? "merge" : calls.every((row) => !row.target) ? "move out" : "keep",
      sizes: [...new Set(calls.flatMap((row) => row.parameters))].sort(),
      units: [...new Set(calls.flatMap((row) => row.units))].sort(),
      findings: template ? pending[template] : [],
      consumers: [...new Set(calls.flatMap((row) => [
        ...row.internalCallPaths, ...Object.values(row.uses).flat(),
      ]))].sort(),
      calls: calls.map((row) => row.method),
    };
  });
}
