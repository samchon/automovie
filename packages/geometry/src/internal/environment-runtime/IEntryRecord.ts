import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentTrack,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import type { IEntryFinding } from "./IEntryFinding";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IVisualFinish } from "./IVisualFinish";
import type { environmentLayout } from "./environmentLayout";

/**
 * What one entry gave to a layout that it shares with others, before anything joined them.
 *
 * It stands in a later layout whose entry has the same key and in which every reading of
 * another entry has the same answer. Another finish or look is painted on its rows, which are
 * shared, so no layout may change one in place.
 */
export interface IEntryRecord {
  /** The structure of the entry with its models, its poses and the frame of the whole. */
  readonly key: string;

  /** The finish of its generated rows, or `null` where the key holds all of it. */
  readonly finish: IVisualFinish | null;

  /** The placed models that its rows show, in the order of `collectTreeModels`. */
  readonly models: readonly IEnvironmentInput.IModel[];

  /** What it gave on the way to its place. */
  readonly draft: IEntryRecord.IPhase;

  /** What it gave once every entry had its place. */
  readonly content: IEntryRecord.IPhase;
}

export namespace IEntryRecord {
  /** The lists of a layout to which an entry appends. */
  export interface IRows {
    readonly collisions: IEnvironmentState["collisions"];
    readonly patches: IEnvironmentState["patches"];
    readonly links: IEnvironmentState["links"];
    readonly drawings: IEnvironmentState["drawings"];
    readonly placements: IAutoMovieEnvironment.IPlacement[];
    readonly spaces: IAutoMovieEnvironment.ISpace[];
    readonly grounds: IEnvironmentState["grounds"];
    readonly terrain: IEnvironmentState["terrain"];
    readonly instances: IEnvironmentState["instances"];
    readonly props: IEnvironmentState["props"];
    readonly portals: IEnvironmentState["portals"];
    readonly layers: IEnvironmentState["layers"];
    readonly rooms: IEnvironmentState["rooms"];
    readonly regions: NonNullable<IEnvironmentState["regions"]>;
    readonly waters: NonNullable<IEnvironmentState["waters"]>;
    readonly mounts: IEnvironmentState["mounts"];
    readonly leaves: IEnvironmentState.ISweeps["leaves"];
    readonly obstacles: IEnvironmentState.ISweeps["obstacles"];
    readonly joints: IEnvironmentState.IMechanism["joints"];
    readonly laws: IEnvironmentState.IMechanism["laws"];
    readonly slides: IEnvironmentState.IMechanism["slides"];
    readonly ways: IEnvironmentState.IMechanism["ways"];
    readonly couplings: IEnvironmentBuilder["couplings"];
  }

  /** The tables in which entries leave values for each other. */
  export interface ITables {
    readonly landings: Map<string, string>;
    readonly rooms: Map<string, IAutoMovieVector3[][]>;
    readonly footprints: Map<string, {
      boundary: IAutoMovieVector3[];
      holes: IAutoMovieVector3[][];
    }[]>;
  }

  /** A value that comes from outside the entry, in the order in which it was read. */
  export type Reading =
    | {
        readonly type: "anchor";
        readonly path: IAutoMovieEnvironmentAnchor["path"];
        readonly frame: IAutoMovieRigidTransform;
        readonly fixture: IEnvironmentState.IFixture | undefined;
      }
    | {
        readonly type: "table";
        readonly table: keyof ITables;
        readonly key: string;
        readonly value: unknown;
      }
    | {
        /** The rooms that its kind chose, for which the kind can look at every entry. */
        readonly type: "rooms";
        readonly rooms: readonly IAutoMovieEnvironmentAnchor["path"][] | undefined;
      }
    | {
        readonly type: "cuts";
        readonly frame: IAutoMovieRigidTransform;
        readonly rings: readonly (readonly IAutoMovieVector3[])[];
      };

  /** A finding, or another entry whose own findings come first at this place. */
  export type Trace = IEntryFinding | { readonly waits: string };

  export interface IPhase {
    /** False once an answer depended on something that no reading names, such as a refusal. */
    settled: boolean;
    readonly readings: Reading[];
    readonly trace: Trace[];
    readonly anchors: IAutoMovieEnvironmentAnchor[];
    readonly tables: ITables;
    readonly rows: IRows;
    /** Every planted model, also one that another entry had listed before. */
    readonly prototypes: Map<string, NonNullable<IEnvironmentState["instanceModels"]>[number]>;
    /** The generated materials that take the finish of the building. */
    readonly finishes: string[];
    /** Which of its drawings are generated, counted from its first one. */
    readonly built: number[];
    readonly things: environmentLayout.IProducts["things"];
    readonly actuators: Map<string, {
      readonly model: IEnvironmentInput.IModel;
      readonly frame: IAutoMovieRigidTransform;
    }>;
    readonly bodies: Map<string, environmentLayout.IBody>;
    readonly definitions: Map<string, environmentLayout.IDefinition>;
    readonly extents: NonNullable<IEnvironmentState["extents"]>;
    fixtures?: IPathTree<string, IEnvironmentState.IFixture>;
    hosts?: IPathTree<string, number>;
    tracks?: IPathTree<string, IAutoMovieEnvironmentTrack>;
    sweepCut?: () => IAutoMovieVector3[][];
  }
}
