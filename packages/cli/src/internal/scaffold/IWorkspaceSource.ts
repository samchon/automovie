import type { Document } from "yaml";

/** One read of a workspace used for both naming and adding a member. */
export interface IWorkspaceSource {
  file: string;
  target: string;
  source: string;
  document: Document;
  root: Map<string, unknown>;
  patterns: readonly string[];
}
