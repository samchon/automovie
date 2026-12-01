import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type WornPropDraw } from "./internal/WornPropDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeWearable } from "./AutoMovieArchetypeWearable";

/** Constructs spectacles with a front bridge pinch and rear nose socket. */
export namespace AutoMovieArchetypeSpectacles {
  /**
   * Build spectacles with the front at Z zero and temples extending toward
   * `-Z`.
   *
   * The `hold` faces `+Z` from the bridge. The `wear` socket faces `-Z` from
   * the back of the front at nose height.
   *
   * @param params Optional ID and frame width and height, temple depth or mass
   *   admitted by the bands. The default ID is `wearable`.
   * @param seed Numeric seed for omitted values. Omit it for a front 0.122
   *   metres across and 0.041 metres high with 0.15 metre temple depth.
   * @returns The front, two temples and their two contact frames.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params: Pick<
      WornPropDraw.IParams,
      "id" | "width" | "depth" | "height" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSpectacles.Affordance,
    AutoMovieArchetypeSpectacles.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof WornPropDraw.prepare<AutoMovieArchetypeSpectacles.Affordance>
    > = WornPropDraw.prepare<AutoMovieArchetypeSpectacles.Affordance>(
      "spectacles",
      params,
      seed,
    );

    // The front standing on its lenses' bottom edge, the temples back from its ends.
    builder.box(
      "front",
      AutoMovieEngineVector3.create(
        d.width,
        d.height,
        AutoMovieArchetypeWearable.THIN,
      ),
      AutoMovieEngineVector3.create(0, d.height / 2, 0),
      {
        color: "#1d1f22",
      },
    );
    for (const [id, sign] of [
      ["leftTemple", 1],
      ["rightTemple", -1],
    ] as const)
      builder.rod(
        id,
        AutoMovieArchetypeWearable.THIN / 2,
        AutoMovieEngineVector3.create(
          (sign * (d.width - AutoMovieArchetypeWearable.THIN)) / 2,
          d.height * 0.7,
          -AutoMovieArchetypeWearable.THIN / 2,
        ),
        AutoMovieEngineVector3.create(
          (sign * (d.width - AutoMovieArchetypeWearable.THIN)) / 2,
          d.height * 0.7,
          -d.depth,
        ),
        { color: "#1d1f22" },
      );
    builder.affordance({
      id: "hold",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, d.height / 2, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "precision",
      aperture: AutoMovieArchetypeWearable.THIN,
    });
    builder.affordance({
      id: "wear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          d.height * 0.4,
          -AutoMovieArchetypeWearable.THIN / 2,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass);
  }

  /** Forward bridge `hold` and rearward nose `wear` socket. */
  export type Affordance = "hold" | "wear";

  /** Front width and height and temple depth in metres. Mass is in kilograms. */
  export type Dimension = "depth" | "height" | "mass" | "width";
}
