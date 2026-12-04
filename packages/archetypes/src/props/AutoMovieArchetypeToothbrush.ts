import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import * as GroomingPropDraw from "../internal/handheld-accessories/GroomingPropDraw";

/** Constructs a toothbrush with an upward bristle contact and a handle grip. */
export namespace AutoMovieArchetypeToothbrush {
  /**
   * Build a toothbrush with its butt at Z zero and bristles toward `+Z`.
   *
   * The 0.028 metre bristle head sits at the far end with its working face
   * toward `+Y`.
   *
   * @param params Optional scene ID and length, handle diameter as `width` or
   *   mass admitted by the bands. The ID defaults to `careItem`.
   * @param seed Numeric seed for omitted values. Omit it for 0.1885 metres
   *   long, 0.011 metres in handle diameter and 0.02 kilograms.
   * @returns The central handle grip and upward bristle surface.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      GroomingPropDraw.IParams,
      "id" | "length" | "width" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeToothbrush.Affordance,
    AutoMovieArchetypeToothbrush.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof GroomingPropDraw.prepare<AutoMovieArchetypeToothbrush.Affordance>
    > = GroomingPropDraw.prepare<AutoMovieArchetypeToothbrush.Affordance>(
      "toothbrush",
      params,
      seed,
    );
    const length: number = d.length!;
    const width: number = d.width!;

    GroomingPropDraw.addHead(
      builder,
      { length, width, head: 0.028, across: width },
      { handle: "#3f8fc4", head: "#eef2f5" },
    );
    return builder.build(d.mass!);
  }

  /** Power `grip` at the handle midpoint and upward `face` on the bristle head. */
  export type Affordance = "face" | "grip";

  /**
   * Overall length along Z and handle diameter as `width`, in metres. Mass is
   * in kilograms.
   */
  export type Dimension = "length" | "mass" | "width";
}
