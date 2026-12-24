import type { IForceContact } from "./IForceContact";
import type { IWeighedBody } from "./IWeighedBody";

/** Bodies that hold each other at one second, with every contact whose force is open. */
export interface IForceSystem {
  /** The bodies. The first one is the one that was asked for. */
  readonly members: readonly IWeighedBody[];

  /** Whether each body is carried by the world, so that nothing asks for the balance of its root. */
  readonly fixed: readonly boolean[];

  readonly contacts: readonly IForceContact[];
}
