import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeSpectacles } from "../AutoMovieArchetypeSpectacles";
import { WornPropDraw } from "./WornPropDraw";

/*
 * Spectacles with a bridge hold and a nose socket.
 * Parameter params: The optional scene ID and any fixed free dimension in metres or
 * kilograms.
 * Parameter seed: The seed for the recorded recipe. Without a seed, the draw uses
 * the original defaults.
 * Returns: The model with its named contact frames in model space.
 * When the model or a fixed parameter lies
 * outside its admitted recipe.
 */
export function createSpectacles(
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
    AutoMovieEngineVector3.create(d.width, d.height, WornPropDraw.THIN),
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
      WornPropDraw.THIN / 2,
      AutoMovieEngineVector3.create(
        (sign * (d.width - WornPropDraw.THIN)) / 2,
        d.height * 0.7,
        -WornPropDraw.THIN / 2,
      ),
      AutoMovieEngineVector3.create(
        (sign * (d.width - WornPropDraw.THIN)) / 2,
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
    aperture: WornPropDraw.THIN,
  });
  builder.affordance({
    id: "wear",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, d.height * 0.4, -WornPropDraw.THIN / 2),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}
