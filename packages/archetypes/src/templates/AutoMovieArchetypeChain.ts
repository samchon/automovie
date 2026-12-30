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
    /** Connected in Object.keys order, with integer indices first in ascending order. */
    readonly links: Readonly<Record<string, Omit<IMountedPart, "at"> & { readonly tip: string }>>;
  }
  export interface IPlan extends IRoot {
    readonly limb: Omit<IMountedPart, "at">;
    /**
     * Named static surfaces in the body's frame, in metres. For one continuous
     * rest surface, give its physical leaves zero opacity. Joints move their
     * own parts independently of these surfaces.
     */
    readonly cages?: IAutoMoviePartAssembly["cages"];
    readonly places: Readonly<Record<string, { readonly at: IAutoMoviePartRef; readonly side: string }>>;
  }
  export interface IBody {
    readonly part: IAutoMoviePartAssembly;
    /** The join of each copy, also its control when the limb moves. */
    readonly limbs: Readonly<Record<string, { readonly joint: string; readonly side: string }>>;
  }

  /** Attach links in order, keeping each rest turn in the two joining ports. */
  export function arm(input: IArm): IAutoMoviePartAssembly {
    return declareChainArm(input);
  }

  /** A branch may grow from any earlier branch or terminate in a supplied part. */
  export function growth(root: IRoot, branches: Readonly<Record<string, IMountedPart>>): IAutoMoviePartAssembly {
    return declareChainGrowth(root, branches);
  }

  /** Repeat one limb definition at keyed ports and return the side and join of each. */
  export function bodyPlan(input: IPlan): IBody {
    return declareChainBodyPlan(input);
  }
}
