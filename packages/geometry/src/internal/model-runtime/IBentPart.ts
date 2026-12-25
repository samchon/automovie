import type {
  IAutoMovieRigCoordinate,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";

/** A slender part that is cut into links, in its own axes. */
export interface IBentPart {
  /** What is drawn and weighs, from the first end to the last one. */
  readonly forms: readonly IModelForm[];

  /** The course of each form. */
  readonly spans: readonly IBentPart.ISpan[];

  /** The hinge that moves each form, `null` for what is held. */
  readonly owners: readonly (string | null)[];

  /** The hinges, each after the one that it rides. */
  readonly hinges: readonly IBentPart.IHinge[];

  /** The coordinate that all of them follow. Absent, each is free. */
  readonly by?: IAutoMovieRigCoordinate;
}
export namespace IBentPart {
  /** Where one form lies on the course. */
  export interface ISpan {
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;
    /** Number of its link. */
    readonly link: number;
  }

  /** One hinge. */
  export interface IHinge {
    readonly id: string;
    /** The hinge that it rides, `null` for what carries the whole part. */
    readonly parent: string | null;
    /** Its place at rest in the axes of the part, `+Y` along what it turns about. */
    readonly frame: IAutoMovieTransform;
    /** Greatest angle either way, degrees. */
    readonly travel: number;
    /** Its angle by the coordinate that bends the part, by rising values of it. */
    readonly rows: readonly IRow[];
  }

  /** Two values that belong together. */
  export interface IRow {
    readonly leader: number;
    readonly follower: number;
  }
}
