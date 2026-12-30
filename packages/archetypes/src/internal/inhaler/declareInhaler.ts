import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeInhaler } from "../../models/props/equipment/AutoMovieArchetypeInhaler";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { INHALER_COLORS } from "./INHALER_COLORS";

/**
 * A sleeve upright on its closed foot, the mouthpiece out of it along `+Z` and
 * the canister that is pressed down into it from above.
 */
export function declareInhaler(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeInhaler.IParams,
  build: AutoMovieArchetypeInhaler.IBuild,
): IAutoMovieModelDeclaration<AutoMovieArchetypeInhaler.Affordance, Dimension> {
  const colors = { ...INHALER_COLORS, ...params.colors };
  const { canister, mouthpiece } = build;
  const height = quantity<Dimension>("height");
  const reach = quantity<Dimension>("reach");
  const width = quantity<Dimension>("width");
  const travel = quantity<Dimension>("travel");
  const half = scaled<Dimension>(0.5, width);
  const wall = scaled<Dimension>(build.wall, width);
  const sleeve = scaled<Dimension>(build.sleeve, height);
  const canisterRadius = scaled(canister, half);
  const lip = scaled(mouthpiece.wide, half);
  const mouth = sum(lip, scaled<Dimension>(mouthpiece.above, width));
  // The canister's lower end comes down onto the foot when it is pressed.
  const low = sum(wall, travel);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "inhaler",
    name: "inhaler",
    draw,
    stands: true,
    parts: [
      roundPart<Dimension>("foot", half, wall, colors.sleeve),
      roundPart<Dimension>(
        "sleeve",
        half,
        difference(sleeve, wall),
        colors.sleeve,
        difference(half, wall),
      ),
      roundPart<Dimension>(
        "mouthpiece",
        lip,
        // From inside the sleeve's wall to the lips.
        difference(reach, sum(half, canisterRadius)),
        colors.sleeve,
        difference(lip, wall),
      ),
      roundPart<Dimension>(
        "canister",
        canisterRadius,
        difference(height, low),
        colors.canister,
      ),
    ],
    connections: [
      placeAt("foot", {}),
      placeAt("sleeve", { y: wall }),
      placeAt("canister", { y: low }),
      placeAt(
        "mouthpiece",
        { y: mouth, z: canisterRadius },
        undefined,
        { x: 90 },
      ),
    ],
    fits: [{ parts: ["sleeve", "mouthpiece"], depth: wall }],
    joints: [
      {
        id: "canister",
        kind: "slider",
        axis: PRESSED,
        surface: { type: "round", radius: canisterRadius },
        at: {
          part: "canister",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel,
        carries: ["canister"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "mouthpiece",
        at: {
          part: "mouthpiece",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: lip,
      },
      {
        id: "rest",
        at: {
          part: "foot",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: half,
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "sleeve",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: width,
        length: difference(sleeve, wall),
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}

type Dimension = AutoMovieArchetypeInhaler.Dimension;
