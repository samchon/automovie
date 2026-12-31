import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";
import { declareLeavesPart } from "../../internal/templates/declareLeavesPart";

/** Hinged leaves with separate travel and a rest coordinate at each pivot. */
export namespace AutoMovieArchetypeLeaves {
  /** A second bearing of one hinge: a carrier port and a leaf port that stay close. */
  export interface IGuide {
    readonly on: IAutoMoviePartRef;
    readonly port: string;
    readonly gap: IAutoMovieModelDeclaration.IExpression<string>;
  }

  /** One hinged leaf and the motion stated for its hinge. */
  export interface ILeaf extends IAutoMovieArchetypeMounted.IBase, IAutoMovieArchetypeMounted.IMotion {
    readonly swing: Exclude<IAutoMoviePartAxis["range"], "endless">;
    readonly home?: IAutoMoviePartAxis["home"];
    readonly stops?: IAutoMoviePartAxis["stops"];
    readonly guide?: IGuide;
  }

  export interface IInput {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly leaves: Readonly<Record<string, ILeaf>>;
    readonly publish?: Pick<
      IAutoMoviePartAssembly,
      "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig" | "draw" | "ground"
    >;
  }

  /** Hinged leaves with separate travel and a rest coordinate at each pivot. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareLeavesPart(input);
  }
}
