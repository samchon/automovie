import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentContent,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";

/** What the layout asks of one kind of content. It knows no kind by its name. */
export interface IEnvironmentKind<Body> {
  /** Resolve local relations and slot requirements before discovering placed models. */
  select?(
    body: IAutoMovieCompilerQueryContext.IData<Body>,
    duplicate: (path: IEnvironmentKind.Path, id: string, reason: string, fix: string) => void,
  ): IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentContent>;

  /** Every face that a finish covers. */
  finishes?(
    body: IAutoMovieCompilerQueryContext.IData<Body>,
  ): readonly IEnvironmentKind.IFace[];

  /** Every model that it places, as often as it states how one stands. */
  models?(
    body: IAutoMovieCompilerQueryContext.IData<Body>,
  ): readonly IEnvironmentKind.IUse[];

  /** Whether its models are placed at rest, and their joints are not read. */
  readonly still?: true;

  /** Whether its models can stand in the way of a leaf that opens. */
  readonly obstacle?: true;

  /**
   * The frames in its own space by which it can be placed.
   *
   * @param asked Whether its place names one.
   */
  anchors?(
    builder: IEnvironmentBuilder,
    id: string,
    body: Body,
    asked: boolean,
  ): ReadonlyMap<string, IAutoMovieRigidTransform>;

  /** The rooms that it can mean where a room places it, or nothing where its own place does. */
  rooms?(
    body: Body,
    entries: Iterable<IAutoMovieEnvironmentEntry>,
  ): readonly IAutoMovieEnvironmentAnchor["path"][] | undefined;

  /**
   * Publish the anchors of a placed content.
   *
   * @returns What draws it once every entry has its anchors.
   */
  lay?(
    builder: IEnvironmentBuilder,
    id: string,
    body: Body,
    placed: IEnvironmentKind.IPlaced,
  ): () => void;
}

export namespace IEnvironmentKind {
  /** A place inside a content, by field names, ids and indices. */
  export type Path = readonly (string | number)[];

  export interface IFace {
    readonly finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | undefined;
    readonly path: Path;
  }

  export interface IUse {
    readonly model: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>;
    /** How the model stands there, where the place states it. */
    readonly stands?: IStand;
  }

  /** A place that states how a model stands there. */
  export interface IStand {
    /** The name of its pose. */
    readonly name: string;
    readonly path: Path;
    /** A replacement directly contains the model, without another model field. */
    readonly direct?: boolean;
    /** How far its joints stand from their rest. */
    readonly values?: Readonly<Record<string, number>> | undefined;
    /** The joints that open it. */
    readonly open?: readonly string[] | undefined;
  }

  export interface IPlaced {
    readonly frame: IAutoMovieRigidTransform;
    readonly anchors: ReadonlyMap<string, IAutoMovieRigidTransform>;
    readonly room: IAutoMovieEnvironmentAnchor["path"] | undefined;
  }
}
