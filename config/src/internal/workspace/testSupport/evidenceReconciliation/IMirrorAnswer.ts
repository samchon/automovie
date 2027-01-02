export interface IMirrorAnswer {
  readonly owner: string;
  readonly mirror: string;
  readonly target: string;
  readonly kind: "evidence" | "evidenceExclude" | "unknown";
  readonly status: string | null;
  readonly malformed: readonly string[];
}

/** Parsed predicate mirror files, preserving duplicate owners and answers. */
