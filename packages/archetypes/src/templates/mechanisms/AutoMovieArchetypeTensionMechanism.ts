import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareTensionMechanism } from "../../internal/templates/tension-mechanism/declareTensionMechanism";
import type { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import type { AutoMovieArchetypeFlex } from "./AutoMovieArchetypeFlex";
import type { AutoMovieArchetypeSpanLine } from "../../primitives/media/AutoMovieArchetypeSpanLine";

/** Elastic limbs and frames coupled to routed lines, catches, triggers and cranks. */
export namespace AutoMovieArchetypeTensionMechanism {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Public names forwarded from a mounted part. */
  export type Names = Partial<
    Record<"ports" | "sites" | "controls" | "bands", Readonly<Record<string, string>>>
  >;

  /** Public maps and mass of the assembled mechanism. */
  export type Publish = Pick<
    IAutoMoviePartAssembly,
    "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig"
  >;

  /** A driven coordinate relation of one moving part. */
  export interface IRatio {
    readonly leader: string;
    readonly ratio: Measure;
    readonly offset?: Measure;
  }

  /** Whole-stroke follow of one moving part from a leader. */
  export interface IStroke {
    readonly leader: string;
    readonly stroke: Measure | true;
  }

  /** One mounted part on a mechanism port. */
  export interface ISlot {
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
    readonly demand: IAutoMoviePartSlot.IDemand & { readonly mount: string };
    readonly at: IAutoMoviePartRef;
    readonly joinPort?: string;
    readonly joinName?: string;
    readonly publish?: Names;
  }

  /** A mounted catch, trigger, crank or ratchet with a hinge or slide joint. */
  export interface ILink extends ISlot {
    readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
    readonly follows?: IRatio | IStroke;
  }

  /** Inputs of one tension mechanism. */
  export interface IInput {
    /** Local occurrence key of the carrier body. */
    readonly base: string;
    /** Carrier body holding the limb and linkage ports. */
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    /** Drive channel or coordinate for the bending limbs. */
    readonly drive?: AutoMovieArchetypeFlex.Drive;
    /** Elastic bending limbs fixed to carrier ports. */
    readonly limbs?: AutoMovieArchetypeFlex.IFromInput["members"];
    /** Routed taut or hanging lines between child ports. */
    readonly lines?: Readonly<Record<string, AutoMovieArchetypeSpanLine.ILine>>;
    /** Catch parts such as sears and pawls. */
    readonly catches?: Readonly<Record<string, ILink>>;
    /** Trigger parts such as levers and buttons. */
    readonly triggers?: Readonly<Record<string, ILink>>;
    /** Crank and ratchet parts. */
    readonly cranks?: Readonly<Record<string, ILink>>;
    /** Additional rig channels from public coupling builders. */
    readonly channels?: readonly AutoMovieArchetypeCoupling.IChannel[];
    /** Additional kinematic couplings from public coupling builders. */
    readonly couplings?: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[];
    readonly draw?: IAutoMoviePartAssembly["draw"];
    readonly ground?: IAutoMoviePartAssembly["ground"];
    readonly publish?: Publish;
  }

  /** Compose bending limbs with lines, catches, triggers, cranks and couplings. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareTensionMechanism(input);
  }
}
