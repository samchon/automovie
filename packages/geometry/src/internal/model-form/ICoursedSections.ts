import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICourseLine } from "./ICourseLine";
import type { IModelForm } from "./IModelForm";

/** The sections of an outline along a course, from its start to its end. */
export interface ICoursedSections {
  readonly sections: readonly ICoursedSections.ISection[];
  readonly faces: readonly (readonly number[])[];
  readonly line: ICourseLine;
  readonly cuts: readonly number[];
  readonly bind?: ICoursedSections.Bind;
}
export namespace ICoursedSections {
  export type Bind = (
    before: ISection,
    after: ISection,
    back: boolean,
    front: boolean,
    forms: IModelForm[],
    first: number,
  ) => void;

  export interface ISection {
    /** Metres along the course. */
    readonly way: number;
    readonly centre: IAutoMovieVector3;
    readonly points: readonly IAutoMovieVector3[];

    /** Whether the solid begins anew here, so that nothing lies between this section and the one before it. */
    readonly begins: boolean;
  }
}
