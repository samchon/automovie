import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { HANDCUFFS_BANDS } from "../../../internal/wearable-geometry/HANDCUFFS_BANDS";
import { HANDCUFFS_MODELS } from "../../../internal/wearable-geometry/HANDCUFFS_MODELS";
import { HANDCUFFS_UNITS } from "../../../internal/wearable-geometry/HANDCUFFS_UNITS";
import { createHandcuffsArchetype } from "../../../internal/wearable-geometry/createHandcuffsArchetype";

/** Constructs a pair of chain handcuffs. */
export namespace AutoMovieArchetypeHandcuffs {
  /**
   * A pair of chain handcuffs lying flat, both cuffs closed: two rigid rings,
   * each a double strand and a single strand that swings on a pivot into the
   * lock box, joined box to box by their chain along `X`.
   *
   * The worn cuff lies at `-X` and the linked cuff at `+X`, each ring round
   * the vertical `Y`, its double strand on the `-Z` side and its single strand
   * on the `+Z` side, the chain's middle over the origin. The lock boxes stand
   * on Y = 0.
   *
   * @param params Source and measured specimen in metres and kilograms.
   * @param seed Stream for open size or catalogue choices.
   * @returns A model declaration with handling and wearing sites.
   */
  export function create(
    params: AutoMovieArchetypeHandcuffs.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHandcuffs.Affordance,
    AutoMovieArchetypeHandcuffs.Dimension
  > {
    return createHandcuffsArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `wear`: the worn cuff's wrist socket, on the inner face midway along its
   *   double strand, `+Y` toward the ring's centre (into the wrist it closes
   *   on) and `+X` round the ring toward the lock box and the chain; the ring's
   *   axis, the forearm's line, is the frame's `Z`. A binding lays this socket
   *   on the wrist (`bindPartner`'s `point`).
   * - `linkedWear`: the linked cuff's wrist socket, the mirror of `wear`, for
   *   the other wrist the chain binds.
   * - `swing`, `linkedSwing`: each cuff's single strand on its pivot, a hinge
   *   about the ring's axis. The rest closes it into the lock box at the drawn
   *   perimeter; a positive travel swings it out, away from the double strand,
   *   to 180° at the widest opening.
   * - `hold`: the chain at its middle, `+X` along it, a power grip round the
   *   links; any turn about the chain is the same grasp.
   */
  export type Affordance =
    | "wear"
    | "linkedWear"
    | "swing"
    | "linkedSwing"
    | "hold";

  /**
   * The dimensions, metres unless stated:
   *
   * - `perimeter`: each closed cuff's inside perimeter, the wrist it holds.
   * - `chain`: the chain's free length between the lock boxes, the most the
   *   two wrists may separate, a binding's `slack`.
   * - `length`: the pair's overall length along `X`.
   * - `mass`: kilograms.
   */
  export type Dimension = "perimeter" | "chain" | "length" | "mass" | "maximumLength" | "strand" | "boxLength" | "boxHeight" | "boxWidth" | "link";

  /** Each dimension's unit, which its band and any model's figure share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HANDCUFFS_UNITS;

  /**
   * Peerless chain handcuffs, each picked whole:
   *
   * - `700C`: the Model 700C, its cuffs joined by a short chain.
   * - `700C-6X`: the Model 700C-6X, its extended chain.
   */
  export type Model = "700C" | "700C-6X";

  /** Manufacturer masses, maximum overall lengths and published chain lengths. */
  export const MODELS = HANDCUFFS_MODELS;

  /** The parameters: the model, and the perimeter fixed inside its band. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    perimeter?: number;
    /** Clear length between lock boxes. Required on the 700C only. */
    chain?: number;
    /** Strand radius and chain radius in metres. */
    strand: number;
    link: number;
    /** Lock dimensions along X, Y and Z. */
    boxLength: number;
    boxHeight: number;
    boxWidth: number;
    /** The scene identifier, `handcuffs` when absent. */
    id?: string;

    /** The Peerless model; drawn from the seed when absent. */
    model?: Model;
  }

  /** The band of the closed inside perimeter. */
  export const BANDS: Readonly<Record<"perimeter", IAutoMovieModelBand>> =
    HANDCUFFS_BANDS;
}
