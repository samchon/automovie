import type { IArchetypeCallFacts } from "./IArchetypeCallFacts";

/** One public call, or one export without a call, as the package publishes it. */
export interface IArchetypePublishedExport extends IArchetypeCallFacts {
  /** Whether the export is a namespace, a constant or only a type. */
  readonly exportKind: "namespace" | "const" | "function" | "type";

  /** Subpaths of `package.json` that reach the export, `.` being the root. */
  readonly subpaths: readonly string[];

  /** Files other than folder indexes that only pass the export on. */
  readonly bridges: readonly string[];

  /** Other public names of the same call, such as a registry's entry. */
  readonly aliases: readonly string[];
}
