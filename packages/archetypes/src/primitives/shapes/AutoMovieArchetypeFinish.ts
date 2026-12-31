import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawingFinish } from "@automovie/interface";
import { declareFinishCut } from "../../internal/primitives/finish/declareFinishCut";
import { declareFinishEased } from "../../internal/primitives/finish/declareFinishEased";
import { declareFinishEdged } from "../../internal/primitives/finish/declareFinishEdged";
import { declareFinishPlate } from "../../internal/primitives/finish/declareFinishPlate";
import { declareFinishRibbed } from "../../internal/primitives/finish/declareFinishRibbed";
import { declareFinishRing } from "../../internal/primitives/finish/declareFinishRing";
import { declareFinishTurned } from "../../internal/primitives/finish/declareFinishTurned";

/** High-detail surface finishes told in shares of the part's own cell. */
export namespace AutoMovieArchetypeFinish {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  type Cut =
    | IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.IRectangle, string>
    | readonly (readonly [first: Measure, second: Measure])[];

  /** Local axis of a finish. */
  export type Axis = IAutoMovieModelDrawingFinish.Axis;

  /** A finish drawing for a part of any size. */
  export type Drawing = IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish, string>;

  /** A body turned about an axis, from meridian shares or Interface arcs. */
  export interface ITurned {
    readonly meridian: readonly (
      | readonly [radius: Measure, height: Measure, rise?: Measure]
      | IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.IMeridianArc, string>
    )[];
    readonly axis?: Axis;
  }

  /** A ring open round local Y from a closed section of its wall. */
  export interface IRing {
    readonly section: readonly (readonly [share: Measure, height: Measure, rise?: Measure])[];
    readonly bore?: Measure | "square";
  }

  /** A box whose edges and corners are rounded while its faces stay flat. */
  export interface IEased {
    readonly edge: Measure;
    readonly corner?: Measure;
    readonly along?: Axis;
  }

  /** A block whose edges are worked between straight stations. */
  export interface IEdged {
    readonly along: Axis;
    readonly unit: Axis | "shortest";
    readonly corner: Measure;
    readonly stations: readonly (readonly [at: Measure, inset: Measure, rise?: Measure])[];
  }

  /** A plate or bar edge worked from the back to the front. */
  export interface ICut {
    readonly unit: Axis | "wall";
    readonly stations: readonly (readonly [at: Measure, inset: Measure])[];
    readonly round?: Measure;
  }

  /** A plate of any outline and holes whose edges lie at the stated stations. */
  export interface IPlate {
    readonly axis: Axis;
    readonly outline: Cut;
    readonly holes?: readonly Cut[];
    readonly stations: readonly (readonly [at: Measure, u: Measure, v?: Measure])[];
  }

  /** Equal ribs or flutes round an axis. */
  export interface IRibbed {
    readonly count: Measure;
    readonly pitch: readonly (readonly [turn: Measure, rib: Measure])[];
    readonly stations: readonly (readonly [at: Measure, body: Measure, rib: Measure])[];
    readonly axis?: Axis;
  }

  /** A solid turned about an axis from its lower end up. */
  export function turned(input: ITurned): Drawing {
    return declareFinishTurned(input);
  }

  /** A closed wall section revolved round local Y. */
  export function ring(input: IRing): Drawing {
    return declareFinishRing(input);
  }

  /** A rounded box whose faces stay flat. */
  export function eased(input: IEased): Drawing {
    return declareFinishEased(input);
  }

  /** A block with straight sides between worked edge stations. */
  export function edged(input: IEdged): Drawing {
    return declareFinishEdged(input);
  }

  /** An extrusion whose edges are worked from the back to the front. */
  export function cut(input: ICut): Drawing {
    return declareFinishCut(input);
  }

  /** A drawn plate cut to an outline and holes with worked stations. */
  export function plate(input: IPlate): Drawing {
    return declareFinishPlate(input);
  }

  /** A form with equal ribs or flutes round an axis. */
  export function ribbed(input: IRibbed): Drawing {
    return declareFinishRibbed(input);
  }
}
