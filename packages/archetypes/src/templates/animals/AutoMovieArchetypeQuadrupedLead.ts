import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartMount,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { QUADRUPED_LEAD_COLORS } from "../../internal/templates/fauna/quadruped-anatomy/QUADRUPED_LEAD_COLORS";
import type { PartMeasure } from "../../internal/templates/fauna/animal-parts/PartMeasure";
import { attachQuadrupedLead } from "../../internal/templates/fauna/animal-parts/attachQuadrupedLead";
import { declareQuadrupedLeadPart } from "../../internal/templates/fauna/animal-parts/declareQuadrupedLeadPart";

/** A collar round a four-legged animal's neck and the lead from it. */
export namespace AutoMovieArchetypeQuadrupedLead {
  /** What was measured of a lead or a rein that hangs. */
  export interface ICord {
    /** How its whole cross section stretches, bends and twists. */
    matter: IAutoMovieModelLine.IMatter;

    /**
     * Its mass, kilograms per metre.
     *
     * @exclusiveMinimum 0
     */
    linearMass: number;
  }

  /** Sizes of the collar and the lead, metres. */
  export interface IParams {
    /**
     * The collar's width along the neck.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * The collar's thickness outward from the neck.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * The whole lead's length from the collar.
     *
     * @exclusiveMinimum 0
     */
    leadLength: number;

    /**
     * Radius of the round lead.
     *
     * @exclusiveMinimum 0
     */
    leadRadius: number;

    /**
     * The measured lead. With it the lead is a limp cord that is fast to the collar
     * and falls until a hand takes it. Absent, it is stiff and stays straight.
     */
    leadCord?: ICord;

    /**
     * Where the collar's middle lies along the neck, a share from its root to the
     * poll; 0.5 when absent.
     */
    along?: number;

    /** The animal's own side that the lead leaves on; its left when absent. */
    side?: "left" | "right";

    /**
     * Height above the floor of the hand that holds the middle of the lead. Absent,
     * the lead runs level.
     */
    handHeight?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The parts that have a color of their own. */
  export type Colored = "collar" | "lead";

  /** The authored colors of a collar and a lead whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = QUADRUPED_LEAD_COLORS;

  /** Parameters for the pure declarative quadruped collar and lead part template. */
  export interface IPartParams {
    readonly neckRadius?: PartMeasure;
    readonly width?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly leadLength?: PartMeasure;
    readonly leadRadius?: PartMeasure;
    readonly side?: "left" | "right";
    readonly massKg?: PartMeasure;
    readonly material?: string;
  }

  /** Options for mounting a collar and lead onto a separately declared carrier with clearance settling. */
  export interface IAttachOptions extends IPartParams {
    readonly site?: string;
    readonly frame?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
    readonly clearParts?: readonly string[];
    readonly toward?: readonly [number, number, number];
    readonly gap?: number;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Declare a pure composable quadruped collar and lead assembly. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareQuadrupedLeadPart(params);
  }

  /** Mount a quadruped collar and lead onto a wearer's neck site through `AutoMovieArchetypePart.attach`. */
  export function attach(
    wearer: IAutoMoviePartMount["wearer"],
    options?: IAttachOptions,
  ): IAutoMoviePartUse {
    return attachQuadrupedLead(wearer, options);
  }
}
