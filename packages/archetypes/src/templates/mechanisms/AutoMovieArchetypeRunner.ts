import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";
import { declareRunner } from "../../internal/templates/declareRunner";

/** A body carried by replaceable running gear, with optional steering. */
export namespace AutoMovieArchetypeRunner {
  /** The names a mounted slot may publish. */
  export type SlotNames = NonNullable<IAutoMovieArchetypeMounted.IBase["publish"]>;

  /** One steered gear entry about its carrier port's `+Y` axis. */
  export interface ISteer {
    /** Name of the hinge and of its control. */
    readonly name: string;
    readonly range: IAutoMoviePartAxis["range"];
    /** The mount of the member in the frame of the kingpin. Its height is the drop and its offset the trail. */
    readonly axle: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
    readonly follows?: IAutoMovieArchetypeMounted.IRatio | IAutoMovieArchetypeMounted.IStroke;
    /** A fork with a body of its own, by its mount on the kingpin. */
    readonly fork?: {
      readonly part: IAutoMoviePart | IAutoMoviePartUse;
      readonly mount: string;
      readonly publish?: SlotNames;
    };
  }

  /** A mounted gear entry, optional omitted, with an optional steering relation. */
  export type IGear = (IAutoMovieArchetypeMounted.IFixed | IAutoMovieArchetypeMounted.IMoving) & {
    readonly steer?: ISteer;
  };

  /** Inputs of one body on its running gear. */
  export interface IInput extends Pick<
    IAutoMoviePartAssembly,
    "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig" | "draw" | "ground"
  > {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    /** Map each mount to its carrier port, or key several ports for one repeated unit. */
    readonly gear: Readonly<Record<string, IGear | undefined>>;
  }

  /** Assemble the gear and publish its contacts. Map a filling's names through its use slot. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareRunner(input);
  }
}
