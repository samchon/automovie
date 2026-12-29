import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse, IAutoMoviePartRef } from "@automovie/interface";
import type { IMountedPart } from "../internal/templates/IMountedPart";
import { declareChainArm } from "../internal/templates/declareChainArm";
import { declareChainGrowth } from "../internal/templates/declareChainGrowth";
import { declareChainBodyPlan } from "../internal/templates/declareChainBodyPlan";

/** Serial links, branches, and independently keyed limbs. */
export namespace AutoMovieArchetypeChain {
  export interface IRoot {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
  }
  export interface IArm extends IRoot {
    readonly socket: string;
    readonly links: Readonly<Record<string, Omit<IMountedPart, "at"> & { readonly tip: string }>>;
  }
  export interface IPlan extends IRoot {
    readonly limb: Omit<IMountedPart, "at">;
    readonly places: Readonly<Record<string, { readonly at: IAutoMoviePartRef; readonly side: string; readonly phase: number }>>;
  }
  export interface IBody {
    readonly part: IAutoMoviePartAssembly;
    readonly limbs: Readonly<Record<string, { readonly joint: string; readonly side: string; readonly phase: number }>>;
  }

  /** Attach links in order, keeping each rest turn in the two joining ports. */
  export function arm(input: IArm): IAutoMoviePartAssembly {
    return declareChainArm(input);
  }

  /** A branch may grow from any earlier branch or terminate in a supplied part. */
  export function growth(root: IRoot, branches: Readonly<Record<string, IMountedPart>>): IAutoMoviePartAssembly {
    return declareChainGrowth(root, branches);
  }

  /** Repeat one limb definition at keyed ports and return the side and phase of each. */
  export function bodyPlan(input: IPlan): IBody {
    return declareChainBodyPlan(input);
  }
}
