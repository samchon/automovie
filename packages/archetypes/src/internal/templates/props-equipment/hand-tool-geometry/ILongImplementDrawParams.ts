import type {
  IAutoMovieModelBend,
  IAutoMovieModelLine,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import type { ILongImplementDrawKindParams } from "./ILongImplementDrawKindParams";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";

/** Each selected implement requires its own measured inputs. */
export type ILongImplementDrawParams = {
  [K in LongImplementDrawKind]: ILongImplementDrawKindParams<K> &
    Record<Inputs[K], number> &
    Options[K];
}[LongImplementDrawKind];

interface Options {
  broom: {
    /** How deep the bristles sink under a measured load; stiff when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /**
     * How far the bristles lean forward or back about their roots, degrees. The
     * joint `lean` then turns them. Stiff when absent.
     *
     * @exclusiveMinimum 0
     */
    lean?: number;
  };
  fishingRod: {
    /**
     * How the blank bends: its ends come within `shortest` of its length, 0.5
     * when absent, in links of at most `longest` metres, 0.2 when absent, by at
     * most `halvings` halvings, 5 when absent. `form` spreads the bend from the
     * tip, at 0, to the handle, at 1: a fast rod bends most near its tip. Even when
     * absent.
     */
    bend?: Partial<
      Pick<IAutoMovieModelBend, "shortest" | "longest" | "halvings" | "form">
    >;
  };
  forestAxe: {
    /**
     * Density of the handle's wood, kilograms per cubic metre, which sizes it
     * from its weight; hickory's 800 when absent.
     *
     * @exclusiveMinimum 0
     */
    handleDensity?: number;
  };
  mop: object;
  shovel: object;
  sling: {
    /** What was measured of the cord's whole cross section; stiff when absent. */
    matter?: IAutoMovieModelLine.IMatter;
  };
  atlatl: object;
  worm: object;
  spongeRammer: object;
  trailHandspike: object;
}

type Swept =
  | "length"
  | "width"
  | "shaftDiameter"
  | "upperGripHeight"
  | "lowerGripHeight"
  | "mass";

interface Inputs {
  forestAxe: "pollInset";
  broom: Swept;
  mop: Swept;
  shovel: "length" | "width" | "crossbar" | "shaftDiameter" | "mass";
  fishingRod: "shaftDiameter";
  sling: "loop" | "knot" | "mass";
  atlatl: "thickness" | "mass";
  spongeRammer: never;
  worm: never;
  trailHandspike: never;
}
