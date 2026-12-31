import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
  IAutoMovieModelFriction,
  IAutoMoviePartLayer,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareMatterDrawn } from "../../internal/primitives/matter/declareMatterDrawn";
import { declareMatterFlight } from "../../internal/primitives/matter/declareMatterFlight";
import { declareMatterFracture } from "../../internal/primitives/matter/declareMatterFracture";
import { declareMatterFrictionPair } from "../../internal/primitives/matter/declareMatterFrictionPair";
import { declareMatterMassBound } from "../../internal/primitives/matter/declareMatterMassBound";
import { declareMatterMeasured } from "../../internal/primitives/matter/declareMatterMeasured";
import { declareMatterShared } from "../../internal/primitives/matter/declareMatterShared";
import { declareMatterSubstance } from "../../internal/primitives/matter/declareMatterSubstance";
import { declareMatterSurfaceLayer } from "../../internal/primitives/matter/declareMatterSurfaceLayer";
import { declareMatterWeighed } from "../../internal/primitives/matter/declareMatterWeighed";
import type { MatterKind } from "../../internal/primitives/matter/MatterKind";
import type { IAutoMovieArchetypeSolid } from "../shapes";

/** Material, mass rules, flight, mass bounds and measured friction of parts. */
export namespace AutoMovieArchetypeMatter {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** A substance named by a row of the measured matter table. */
  export type Kind = MatterKind;

  /** A material name known to the compiler or a custom substance record. */
  export type Material = AutoMovieModelMaterial;

  /** A matter for one solid, or one leaf among several leaves of a solid. */
  export type Matter = IAutoMovieArchetypeSolid["matter"];

  /** A matter of several leaves of one solid. */
  export type ManyMatter = IAutoMovieArchetypeSolid.IManyMatter;

  /** A custom physical substance with its measured density, friction and sound. */
  export type Substance = NonNullable<Matter["substance"]>;

  /** One inside-out surface coat or cover layer. */
  export type Layer = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLayer, string>;

  /** Drag, restitution and impact outcome of a flying part. */
  export type Flight = NonNullable<IAutoMoviePartLeaf["flight"]>;

  /** A lower mass bound applied before mass aggregation. */
  export type MassBound = IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelDeclaration.IMassBound,
    string
  >;

  /** One measured friction pair against another material. */
  export type FrictionPair = IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelFriction,
    string
  >;

  /** Appearance fields of a measured leaf matter. */
  export type IMeasuredInput = Omit<Matter, "weight"> & {
    /** Measured mass in kilograms. */
    readonly kg: Measure;
  };

  /** Appearance fields of a drawn-only leaf matter. */
  export type IDrawnInput = Omit<Matter, "weight">;

  /** Inputs of one lower mass bound. */
  export interface IMassBoundInput {
    /** Positive lower mass in kilograms. */
    readonly minimum: Measure;
    /** Publication and conditions that measured the bound. */
    readonly source: string;
  }

  /** Inputs of one measured friction pair. */
  export interface IFrictionPairInput {
    /** Identifier of the material touched. */
    readonly against: string;
    /** Static coefficient of friction, nonnegative. */
    readonly static: Measure;
    /** Kinetic coefficient of friction, nonnegative and at most the static one. */
    readonly kinetic: Measure;
    /** Publication and conditions that measured the pair. */
    readonly source: string;
  }

  /** Matter of one substance by its measured volumetric density. */
  export function weighed(kind: Kind): ManyMatter {
    return declareMatterWeighed(kind);
  }

  /** Matter of one substance taking a relative density inside an assembly's stated mass. */
  export function shared(kind: Kind): ManyMatter {
    return declareMatterShared(kind);
  }

  /** Matter of one solid with a measured mass in kilograms. */
  export function measured(input: IMeasuredInput): Matter {
    return declareMatterMeasured(input);
  }

  /** Matter of a drawn-only leaf that adds neither mass nor collider. */
  export function drawn(input: IDrawnInput = {}): Matter {
    return declareMatterDrawn(input);
  }

  /** A custom substance statement, with absent measurements left unknown. */
  export function substance(input: Substance): Substance {
    return declareMatterSubstance(input);
  }

  /** One inside-out surface coat or positive-thickness cover layer. */
  export function surfaceLayer(input: Layer): Layer {
    return declareMatterSurfaceLayer(input);
  }

  /** Drag, restitution and impact outcome of a flying part. */
  export function flight(input: Flight): Flight {
    return declareMatterFlight(input);
  }

  /** A fracture threshold in joules that breaks a flying part. */
  export function fracture(energy: Measure): Flight {
    return declareMatterFracture(energy);
  }

  /** A sourced lower mass bound in kilograms. */
  export function massBound(input: IMassBoundInput): MassBound {
    return declareMatterMassBound(input);
  }

  /** One measured friction pair against another material. */
  export function frictionPair(input: IFrictionPairInput): FrictionPair {
    return declareMatterFrictionPair(input);
  }
}
