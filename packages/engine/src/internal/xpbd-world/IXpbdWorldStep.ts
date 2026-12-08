import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IXpbdJointTopology } from "./IXpbdJointTopology";

export interface IXpbdWorldStep {
  readonly timestep: number;
  readonly gravity: IAutoMovieVector3;
  readonly allowedError: number;
  readonly contactFrequency: number;
  /** Substeps one broad-phase collection is widened to cover. */
  readonly substeps: number;
  readonly bodies: readonly AutoMovieEngineXpbdBody[];
  readonly colliders: readonly AutoMovieEngineXpbdCollider[];
  readonly filter: AutoMovieEngineXpbdWorld.Filter;
  readonly topology: () => IXpbdJointTopology;
  readonly readContacts: () => readonly AutoMovieEngineXpbdWorld.IContact[];
  readonly writeContacts: (
    contacts: AutoMovieEngineXpbdWorld.IContact[],
  ) => void;
}
