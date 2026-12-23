import type { IMomentEdge } from "./IMomentEdge";

/** A closed chain of bounds that asks for more seconds than none. */
export interface IMomentRing {
  /** Its bounds, each beginning where the one before it ends. */
  readonly edges: readonly IMomentEdge[];

  /** Seconds that it asks for, above 0. */
  readonly least: number;

  /** What it gives way for each unit of giving. */
  readonly share: number;
}
