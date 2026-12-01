import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type GroomingPropDraw } from "./internal/GroomingPropDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCareItem } from "./AutoMovieArchetypeCareItem";

/** Constructs an exposed lipstick tip and a precision grip on its case. */
export namespace AutoMovieArchetypeLipstick {
  /**
   * Build a horizontal lipstick case with its exposed bullet facing `+Z`.
   *
   * The case starts at Z zero. The bullet extends the final 0.015 metres and
   * its tip is the axial `face`.
   *
   * @param params Optional scene ID and length, case diameter as `width` or
   *   mass admitted by the bands. The ID defaults to `careItem`.
   * @param seed Numeric seed for omitted values. Omit it for 0.074 metres long,
   *   0.021 metres in case diameter and 0.02 kilograms.
   * @returns The case's round precision grip and axial tip contact.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      GroomingPropDraw.IParams,
      "id" | "length" | "width" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeLipstick.Affordance,
    AutoMovieArchetypeLipstick.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof GroomingPropDraw.prepare<AutoMovieArchetypeLipstick.Affordance>
    > = GroomingPropDraw.prepare<AutoMovieArchetypeLipstick.Affordance>(
      "lipstick",
      params,
      seed,
    );
    const length: number = d.length!;
    const width: number = d.width!;

    // A case held in the fingers, its bullet out of its far end.
    builder.rod(
      "case",
      width / 2,
      AutoMovieEngineVector3.create(0, width / 2, 0),
      AutoMovieEngineVector3.create(
        0,
        width / 2,
        length - AutoMovieArchetypeCareItem.BULLET,
      ),
      { color: "#1d1f22" },
    );
    builder.rod(
      "bullet",
      width * 0.3,
      AutoMovieEngineVector3.create(
        0,
        width / 2,
        length - AutoMovieArchetypeCareItem.BULLET,
      ),
      AutoMovieEngineVector3.create(0, width / 2, length),
      { color: "#b22234" },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          width / 2,
          (length - AutoMovieArchetypeCareItem.BULLET) / 2,
        ),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: width,
      length: length - AutoMovieArchetypeCareItem.BULLET,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, width / 2, length),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!);
  }

  /**
   * Precision `grip` across the case and axial `face` at the exposed bullet
   * tip.
   */
  export type Affordance = "face" | "grip";

  /**
   * Overall length and case diameter as `width` in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "length" | "mass" | "width";
}
