import type {
  IAutoMovieMotionHumanBinding,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import type { IPhaseRequest } from "../performance/IPhaseRequest";
import type { ICycleClock } from "./ICycleClock";

export function cycleClock(
  sequence: IPhaseRequest["sequence"],
  cycle: IAutoMovieMotionHumanBinding.ICycle,
): IAutoMovieResult<ICycleClock, Registry.IRelative<string>, null> {
  const { count, first, last, boundary } = cycle;
  const errors: Registry.IRelative<string>[] = [];
  const opening: number = sequence.phases.findIndex(
    (phase) => phase.name === first,
  );
  const closing: number = sequence.phases.findIndex(
    (phase) => phase.name === last,
  );
  const source: Set<string> = new Set(["start", "end"]);
  const local: Set<string> = new Set();
  const published: Set<string> = new Set(["start", "end"]);

  function invalid(
    field: keyof typeof cycle,
    expected: string,
    reason: string,
  ): void {
    errors.push(
      motionFinding(
        "motion.phase",
        "parameter",
        ["cycle", field],
        cycle[field],
        expected,
        reason,
        "Provide " + expected + ".",
      ),
    );
  }
  const validCount: boolean = Number.isSafeInteger(count) && count > 0;
  if (!validCount)
    invalid("count", "a positive safe integer", "Each pass needs an exact ordinal.");
  if (opening < 0)
    invalid("first", "a phase name", "The opening phase is missing.");
  if (closing < 0 || closing < opening)
    invalid("last", "a phase at or after the opening", "The range must end on its clock.");

  function declare(
    name: string,
    repeated: boolean,
    path: readonly (string | number)[],
  ): void {
    if (!name.trim() || source.has(name))
      errors.push(motionFinding("motion.phase", "duplicate", path, name, "a unique nonblank instant",
        "Cycle references must identify one instant.", "Give the instant an unused name."));
    source.add(name);
    (repeated ? local : published).add(name);
  }
  for (const [index, phase] of sequence.phases.entries())
    declare(phase.name, index >= opening && index <= closing, ["timing", "phases", index, "name"]);
  const phases: Set<string> = new Set(source);
  for (const [name, aliases] of Object.entries(sequence.names ?? {})) {
    const path: string[] = ["timing", "names", name];
    if (!phases.has(name))
      errors.push(motionFinding("motion.phase", "reference", path, name, "a phase, start or end",
        "The alias has no boundary.", "Name an existing phase, start or end."));
    if (typeof aliases === "string") declare(aliases, local.has(name), path);
    else aliases?.forEach((alias: string, index: number) => declare(alias, local.has(name), [...path, index]));
  }
  if (!boundary.trim() || source.has(boundary))
    invalid("boundary", "a distinct nonblank boundary", "The successor needs a private name.");
  // The phase clock stores all instants, including start, end and aliases, in one JS array.
  if (validCount && published.size + count * local.size > 0xffff_ffff)
    invalid("count", "a clock representable by an array", "The complete instant list exceeds the array length limit.");
  if (errors.length) return { success: false, value: null, errors };

  const expanded: IPhaseRequest["sequence"]["phases"][number][] = sequence.phases.slice(
    0,
    opening,
  );
  const names: Record<string, string | readonly string[] | undefined> = Object.create(
    null,
  );
  for (const [name, aliases] of Object.entries(sequence.names ?? {}))
    if (!local.has(name)) names[name] = aliases;

  // Inclusive block and single bookends: music21 40e95ae567, music21/repeat.py:1469-1547,
  // music21/test/test_repeat.py:397-439. Here every pass has its own decimal suffix.
  for (let pass: number = 0; pass < count; pass++) {
    function publish(stem: string, path: readonly (string | number)[]): string {
      const name: string = stem + (pass + 1);
      if (name === boundary || local.has(name) || published.has(name))
        errors.push({
          ...motionFinding("motion.phase", "duplicate", path, name, "a distinct indexed instant",
            "A generated name collides with another reference.", "Rename the conflicting instant."),
          via: [{ segments: [], iteration: pass }],
        });
      published.add(name);
      return name;
    }
    for (let index: number = opening; index <= closing; index++) {
      const phase: typeof expanded[number] = sequence.phases[index]!;
      const name: string = publish(phase.name, [
        "timing",
        "phases",
        index,
        "name",
      ]);
      expanded.push({ ...phase, name });
      if (!sequence.names || !Object.hasOwn(sequence.names, phase.name))
        continue;
      const aliases: string | readonly string[] | undefined = sequence.names[phase.name];
      const path: string[] = ["timing", "names", phase.name];
      names[name] = typeof aliases === "string" ? publish(aliases, path)
        : aliases?.map((alias, i) => publish(alias, [...path, i]));
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  for (let index: number = closing + 1; index < sequence.phases.length; index++)
    expanded.push(sequence.phases[index]!);
  return {
    success: true,
    value: {
      ...cycle,
      local,
      published,
      successor: sequence.phases[closing + 1]?.name ?? "end",
      sequence: {
        ...sequence,
        phases: expanded,
        ...(sequence.names && { names }),
      },
    },
  };
}
