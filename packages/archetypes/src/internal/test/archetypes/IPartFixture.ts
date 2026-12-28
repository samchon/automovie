import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelProducts } from "@automovie/interface";

/** Parts as the compiler makes them, by the names that a test gives them. */
export interface IPartFixture {
  readonly compiler: AutoMovieCompiler;

  /** Pose a part, alone or as it moves there from other values, and read where a public port stands. */
  readonly port: (
    id: string,
    port: string,
    values?: Readonly<Record<string, number>>,
    from?: Readonly<Record<string, number>>,
  ) => IPartFixture.IPort;

  /** Bounds of what is drawn at rest, metres. */
  readonly extent: (id: string) => IAutoMovieModelProducts.IExtent;

  /** Mass in kilograms and its centre at rest. */
  readonly weigh: (id: string) => IPartFixture.IWeight;

  /** Ids of every site. */
  readonly sites: (id: string) => readonly string[];

  readonly close: () => void;
}

export namespace IPartFixture {
  /** Three coordinates in the frame of the model. */
  export type Triple = readonly [number, number, number];

  export interface IWeight {
    readonly mass: number;
    readonly centre: Triple;
  }

  /** A posed port in the model's metres. */
  export interface IPort {
    readonly at: Triple;

    /** Where its `+Y` points. */
    readonly out: Triple;

    /** Where its `+X` points. */
    readonly along: Triple;
  }
}
