import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartFrameOnly,
} from "@automovie/interface";

import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";
import { declarePosedPart } from "../../internal/templates/declarePosedPart";

/** Bodies drawn in one common rest frame, joined about axes stated in that frame. */
export namespace AutoMovieArchetypePosed {
  export interface IInput {
    readonly base: string;
    readonly bodies: Readonly<Record<string, IBody>>;
    readonly joints?: Readonly<Record<string, IJoint>>;
    readonly publish?: IAutoMovieArchetypeMounted.Publish;
  }

  export interface IBody {
    /** Fixed on this body. `place` is the pose of the mount in the common frame. */
    readonly members: Readonly<Record<string, Omit<IAutoMovieArchetypeMounted.IFixed, "at"> & {
      readonly place?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
    }>>;
    /** Further named frames on this body, for lines, webs, bends, ports and sites. */
    readonly ports?: IAutoMoviePartFrameOnly["ports"];
    readonly sites?: IAutoMoviePartFrameOnly["sites"];
  }

  export interface IJoint extends IAutoMovieArchetypeMounted.IMotion {
    /** Body that carries the moving body. */
    readonly on: string;
    /** Body that moves. */
    readonly moves: string;
    /** The joint axis frame in the common frame at rest. */
    readonly axis: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
    readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
  }

  /** Bodies in one common rest frame with joints and published names. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declarePosedPart(input);
  }
}
