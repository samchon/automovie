import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { AutoMovieCoreXpbdCollider } from "../../physics/collision/AutoMovieCoreXpbdCollider";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
import type { IXpbdJointTopology } from "./IXpbdJointTopology";

export interface IXpbdWorldStep {
  readonly timestep: number;
  readonly gravity: IAutoMovieVector3;
  readonly allowedError: number;
  readonly contactFrequency: number;
  /** Substeps one broad-phase collection is widened to cover. */
  readonly substeps: number;
  readonly bodies: readonly AutoMovieCoreXpbdBody[];
  readonly colliders: readonly AutoMovieCoreXpbdCollider[];
  readonly filter: AutoMovieCoreXpbdWorld.Filter;
  readonly topology: () => IXpbdJointTopology;
  readonly readContacts: () => readonly AutoMovieCoreXpbdWorld.IContact[];
  readonly writeContacts: (
    contacts: AutoMovieCoreXpbdWorld.IContact[],
  ) => void;
}
