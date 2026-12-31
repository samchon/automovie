import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareMixerCompose } from "../../internal/templates/AutoMovieArchetypeMixer/declareMixerCompose";
import { declareMixerDeck } from "../../internal/templates/AutoMovieArchetypeMixer/declareMixerDeck";

/** Reusable deck-mounted two-axis plumbing mixer and basin deck. */
export namespace AutoMovieArchetypeMixer {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Optional stream channel emitted from the fixed spout mouth. */
  export interface IStream {
    readonly flow: Measure;
    readonly speed: Measure;
    readonly falls: Measure;
    readonly color?: string;
    readonly material?: string;
  }

  /** Dimensions and options of a reusable two-axis deck mixer. */
  export interface IParams {
    readonly bodyHeight?: Measure;
    readonly bodyDiameter?: Measure;
    readonly outletHeight?: Measure;
    readonly spoutReach?: Measure;
    readonly spoutDiameter?: Measure;
    readonly leverWidth?: Measure;
    readonly leverHeight?: Measure;
    readonly leverDepth?: Measure;
    readonly leverTurn?: Measure;
    readonly leverLift?: Measure;
    readonly leverOrigin?: "center" | "cold";
    readonly material?: string;
    readonly mass?: Measure;
    readonly stream?: IStream;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
    readonly bodyDrawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Deck slab and mounted mixer composition inputs. */
  export interface IDeckParams {
    readonly width?: Measure;
    readonly depth?: Measure;
    readonly thickness?: Measure;
    readonly mixerInset?: Measure;
    readonly material?: string;
    readonly mixer?: IAutoMoviePart | IAutoMoviePartUse;
    readonly hasStream?: boolean;
    readonly slabDrawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a deck-mounted mixer with coupled tap and lift hinges and a fixed mouth. */
  export function compose(params?: IParams): IAutoMoviePartAssembly {
    return declareMixerCompose(params);
  }

  /** Mount a reusable or supplied mixer on a basin or sink deck. */
  export function deck(params?: IDeckParams): IAutoMoviePartAssembly {
    return declareMixerDeck(params);
  }
}
