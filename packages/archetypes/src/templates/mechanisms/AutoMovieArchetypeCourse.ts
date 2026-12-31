import type {
  AutoMovieStagingUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartCourse,
  IAutoMoviePartUse,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { declareCoursePart } from "../../internal/templates/declareCoursePart";

/** Equal members along one course, at rest or travelling. */
export namespace AutoMovieArchetypeCourse {
  /** Public names forwarded from one member to its copy. */
  export type Publish = Partial<
    Record<"ports" | "sites" | "controls" | "bands", Readonly<Record<string, string>>>
  >;

  /** The travel of every copy along the course, driven by a channel. */
  export interface ITravel {
    readonly control: string;
    readonly unit: AutoMovieStagingUnit;
    readonly range: IAutoMovieRigRange | null;
    readonly rest: number;
    readonly step: number | "distance";
    readonly closed?: true;
  }

  /** One member, its course, optional travel and published names. */
  export interface IInput {
    readonly member: IAutoMoviePart | IAutoMoviePartUse;
    readonly course: IAutoMovieModelDeclaration.IBind<
      Omit<IAutoMoviePartCourse, "travels" | "scatter">,
      string
    >;
    readonly travel?: ITravel;
    readonly draw?: IAutoMoviePartAssembly["draw"];
    readonly ground?: IAutoMoviePartAssembly["ground"];
    readonly publish?: Publish;
  }

  /** Declare equal members along one course, at rest or travelling. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareCoursePart(input);
  }
}
