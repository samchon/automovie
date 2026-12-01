import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type LongImplementDraw } from "./internal/LongImplementDraw";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeLongTool } from "./AutoMovieArchetypeLongTool";

/** Public operations for Auto Movie Archetype Mop. */
export namespace AutoMovieArchetypeMop {
  /**
   * Mop with a wide pad and a two-hand shaft. Fixed `upperGrip` and `lowerGrip`
   * handles on the clear shaft take the two hands of a floor stroke.
   *
   * @param params The optional scene ID and any fixed free dimension in metres
   *   or kilograms.
   * @param seed The seed for the recorded recipe. Without a seed, the draw uses
   *   the original defaults.
   * @returns The model with its named contact frames in model space.
   * @throws {AutoMovieArchetypeRefusal} When the model or a fixed parameter
   *   lies outside its admitted recipe.
   */
  export function create(
    params: Pick<
      LongImplementDraw.IParams,
      "id" | "length" | "shaftDiameter" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeMop.Affordance,
    AutoMovieArchetypeMop.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof LongImplementDraw.prepare<AutoMovieArchetypeMop.Affordance>
    > = LongImplementDraw.prepare<AutoMovieArchetypeMop.Affordance>(
      "mop",
      params,
      seed,
    );
    const radius: number = d.shaftDiameter! / 2;

    LongImplementDraw.groundTool(
      builder,
      {
        width: AutoMovieArchetypeLongTool.HEAD_WIDTH,
        height: PAD,
        depth: 0.12,
        color: "#c9a24a",
        density: 1,
      },
      { radius, top: d.length! },
    );

    // An upper hand and a lower hand push in distinct places on one shaft, at
    // 0.73 and 0.53 of the clear shaft above the pad (a two-handed push).
    for (const [id, share] of [
      ["upperGrip", 0.73],
      ["lowerGrip", 0.53],
    ] as const)
      builder.affordance({
        id,
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, PAD + share * (d.length! - PAD), 0),
          AutoMovieEngineVector3.create(0, 0, -1),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "power",
        aperture: 2 * radius,
      });
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The mop stands on its pad with the shaft up `+Y`:
   *
   * - `face`: the pad's underside at the model's origin, the working face that
   *   wipes the floor. Its `+Y` points down and its `+X` along the 0.3 m wide
   *   pad.
   * - `shaft`: the whole shaft above the 3 cm pad, a bar both hands hold in a
   *   two-hand grip round the `shaftDiameter`, framed at its middle with `+X`
   *   up the shaft and `+Y` toward `-Z`.
   * - `upperGrip`, `lowerGrip`: the two hands' places on the shaft for a floor
   *   stroke, at 0.73 and 0.53 of the shaft's height above the pad. Each is a
   *   handle a hand holds in a power grip, with `+X` up the shaft and `+Y`
   *   toward `-Z`.
   *
   * Any turn about the shaft is the same grasp.
   */
  export type Affordance = "face" | "shaft" | "upperGrip" | "lowerGrip";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass" | "shaftDiameter";
}

/*
 * The pad block's height, metres.
 */
const PAD: number = 0.03;
