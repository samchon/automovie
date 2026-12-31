import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";
import { declareSlidesPart } from "../../internal/templates/declareSlidesPart";

/** Sliding members with separate travel and a rest coordinate at each rail. */
export namespace AutoMovieArchetypeSlides {
  /** A second bearing of one slide: a carrier port and a member port that stay close. */
  export interface IGuide {
    readonly on: IAutoMoviePartRef;
    readonly port: string;
    readonly gap: IAutoMovieModelDeclaration.IExpression<string>;
  }

  /** One sliding member and the motion stated for its slide. */
  export interface ISlide extends IAutoMovieArchetypeMounted.IBase, IAutoMovieArchetypeMounted.IMotion {
    readonly travel: Exclude<IAutoMoviePartAxis["range"], "endless">;
    readonly home?: IAutoMoviePartAxis["home"];
    readonly stops?: IAutoMoviePartAxis["stops"];
    readonly guide?: IGuide;
  }

  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly slides: Readonly<Record<string, ISlide>>;
    readonly publish?: Pick<
      IAutoMoviePartAssembly,
      "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig" | "draw" | "ground"
    >;
  }

  /** Sliding members with separate travel and a rest coordinate at each rail. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareSlidesPart(input);
  }
}
