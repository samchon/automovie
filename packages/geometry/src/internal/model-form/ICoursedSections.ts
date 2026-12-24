import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICourseLine } from "./ICourseLine";

/** The sections of an outline along a course, from its start to its end. */
export interface ICoursedSections {
  readonly sections: readonly ICoursedSections.ISection[];
  readonly faces: readonly (readonly number[])[];
  readonly line: ICourseLine;
  readonly cuts: readonly number[];
}
export namespace ICoursedSections {
  export interface ISection {
    /** Metres along the course. */
    readonly way: number;
    readonly centre: IAutoMovieVector3;
    readonly points: readonly IAutoMovieVector3[];
  }
}
