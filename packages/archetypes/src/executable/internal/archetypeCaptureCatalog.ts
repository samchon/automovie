import type { IArchetypeCase } from "../cases/IArchetypeCase";
import { listArchetypeCases } from "../cases/listArchetypeCases";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureDetails } from "./archetypeCaptureDetails";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import { captureArchetypeCase } from "./capture-subjects/captureArchetypeCase";

/**
 * The archetypes the capture subjects module draws, by subject name:
 *
 * - each case of `listArchetypeCases` under its own name, in the state it poses
 * - the public two-layer specimens of `archetypeCaptureDetails` at rest and at
 *   high detail, under their export name and `<name>-detail-high`
 * - the broken models of `archetypeCaptureBreakage`, whose blow no case states
 *
 * A new case or specimen is drawn without an entry here.
 *
 * @returns The subjects by name.
 */
export function archetypeCaptureCatalog(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  const subjects: Record<string, ArchetypeCaptureSubjectFactory> = {
    ...Object.fromEntries(
      Object.entries(listArchetypeCases()).map(
        ([name, one]: [string, IArchetypeCase]): [string, ArchetypeCaptureSubjectFactory] => [
          name,
          captureArchetypeCase(name, one),
        ],
      ),
    ),
    ...archetypeCaptureBreakage(),
  };
  for (const [name, { create, state }] of Object.entries(archetypeCaptureDetails())) {
    const high: string = `${name}-detail-high`;
    subjects[name] ??= captureArchetypeCase(name, { create: () => create({}), state });
    subjects[high] = captureArchetypeCase(high, { create: () => create({ detail: "high" }), state });
  }
  return subjects;
}
