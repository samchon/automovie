import type { IArchetypeCase } from "../cases/IArchetypeCase";
import type { IArchetypeFamily } from "../cases/internal/IArchetypeFamily";
import { listArchetypeFamilies } from "../cases/internal/listArchetypeFamilies";
import { listArchetypeCases } from "../cases/listArchetypeCases";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureDetails } from "./archetypeCaptureDetails";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import { captureArchetypeCase } from "./capture-subjects/captureArchetypeCase";

/**
 * The archetypes the capture subjects module draws, by subject name:
 *
 * - each case of `listArchetypeCases` under its own name, in the state it poses
 * - each family of `listArchetypeFamilies` at rest, under its export name and,
 *   where it has kinds, `-<kind>`
 * - a matching `-detail-high` subject for each specimen with a detailed surface
 * - the broken models of `archetypeCaptureBreakage`, whose blow no case states
 *
 * A new family or case is drawn without an entry here.
 *
 * @returns The subjects by name.
 */
export function archetypeCaptureCatalog(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  const families = listArchetypeFamilies();
  const subjects: Record<string, ArchetypeCaptureSubjectFactory> = {
    ...Object.fromEntries(
      Object.entries(families).map(
        ([name, { create }]: [string, IArchetypeFamily]) => {
          const subject: string = name.replace("/", "-");
          return [
            subject,
            captureArchetypeCase(subject, { create: () => create(undefined, 1) }),
          ];
        },
      ),
    ),
    ...Object.fromEntries(
      Object.entries(listArchetypeCases()).map(
        ([name, one]: [string, IArchetypeCase]) => [name, captureArchetypeCase(name, one)],
      ),
    ),
    ...archetypeCaptureBreakage(),
  };
  for (const [name, { create, state }] of Object.entries(archetypeCaptureDetails(families))) {
    const high: string = `${name}-detail-high`;
    subjects[name] ??= captureArchetypeCase(name, { create: () => create({}), state });
    subjects[high] = captureArchetypeCase(high, { create: () => create({ detail: "high" }), state });
  }
  return subjects;
}
