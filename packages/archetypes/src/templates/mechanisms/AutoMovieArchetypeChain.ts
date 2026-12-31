import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareChainArm } from "../../internal/templates/declareChainArm";
import { declareChainBodyPlan } from "../../internal/templates/declareChainBodyPlan";
import { declareChainGrowth } from "../../internal/templates/declareChainGrowth";
import { declareChainLink } from "../../internal/templates/declareChainLink";
import type { IAutoMovieArchetypeMounted } from "./IAutoMovieArchetypeMounted";

/** Serial links, branches, limbs on a body, and the two hinge ends of a link. */
export namespace AutoMovieArchetypeChain {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** A mounted member without the place that the relation supplies. */
  export type LimbSlot =
    | Omit<IAutoMovieArchetypeMounted.IFixed, "at">
    | Omit<IAutoMovieArchetypeMounted.IMoving, "at">;

  /** A mounted link of an arm, with the port of its far end. */
  export type LinkSlot = LimbSlot & { readonly tip: string };

  export interface IRoot {
    readonly base: string;
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly publish?: IAutoMovieArchetypeMounted.Publish;
  }

  export interface IArm extends IRoot {
    readonly socket: string;
    /** Connected in Object.keys order, with integer indices first in ascending order. */
    readonly links: Readonly<Record<string, LinkSlot>>;
  }

  export interface IPlan extends IRoot {
    readonly limb: LimbSlot;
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

  /** Inputs of one link that hinges at both its root and its tip. */
  export interface ILink {
    readonly part: IAutoMoviePartLeaf;
    readonly root: readonly [Measure, Measure, Measure];
    readonly tip: readonly [Measure, Measure, Measure];
    readonly about: readonly [Measure, Measure, Measure];
    readonly along: readonly [Measure, Measure, Measure];
  }

  /** Attach links in order, keeping each rest turn in the two joining ports. */
  export function arm(input: IArm): IAutoMoviePartAssembly {
    return declareChainArm(input);
  }

  /** A branch may grow from any earlier branch or terminate in a supplied part. */
  export function growth(root: IRoot, branches: Readonly<Record<string, IAutoMovieArchetypeMounted>>): IAutoMoviePartAssembly {
    return declareChainGrowth(root, branches);
  }

  /** Repeat one limb definition at keyed ports and return the side and join of each. */
  export function bodyPlan(input: IPlan): IBody {
    return declareChainBodyPlan(input);
  }

  /** Add root and tip hinge ports with common directions to one link. */
  export function link(input: ILink): IAutoMoviePartLeaf {
    return declareChainLink(input);
  }
}
