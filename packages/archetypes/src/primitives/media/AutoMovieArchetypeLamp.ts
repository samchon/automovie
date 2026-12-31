import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartLight,
} from "@automovie/interface";

import { declareLampPart } from "../../internal/primitives/lamp/declareLampPart";

/** Lamps that light one emissive body and its light by one channel per effect. */
export namespace AutoMovieArchetypeLamp {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  type PlacedLight<Light> = Light extends unknown
    ? Omit<Light, "at"> & { readonly at: string }
    : never;

  /** An Interface part light with bindable fields, whose `at` is the name of one port of the body. */
  export type Light = PlacedLight<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLight, string>>;

  /** An emissive leaf, its optional light and the strength of each channel. */
  export interface IInput {
    /** An emissive leaf whose ports are the public ports of the lamp. */
    readonly body: IAutoMoviePartLeaf;
    /** A light mounted on the named port of `body`, from 0 to 1 at rest. */
    readonly light?: Light;
    /** Strength of each named channel, sharing the glow; absent, one channel `lit` of full strength. */
    readonly channels?: Readonly<Record<string, Measure>>;
  }

  /** State one emissive leaf with one channel per effect and publish the ports of its body. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareLampPart(input);
  }
}
