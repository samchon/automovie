import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageTrailHandspike } from "../../models/props/equipment/AutoMovieArchetypeStageTrailHandspike";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { roundPart } from "../device-parts/roundPart";
import type { IStageImplementRod } from "./IStageImplementRod";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { STAGE_TRAIL_HANDSPIKE_BUILD } from "./STAGE_TRAIL_HANDSPIKE_BUILD";
import { STAGE_TRAIL_HANDSPIKE_COLORS } from "./STAGE_TRAIL_HANDSPIKE_COLORS";
import { declareStageFieldImplement } from "./declareStageFieldImplement";

/**
 * A hickory lever that widens over its conical foot and narrows to its upper
 * end. An iron stop passes through the foot, and a strap near the small end
 * carries a ring.
 */
export function declareStageTrailHandspike(
  params: AutoMovieArchetypeStageTrailHandspike.IParams,
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageTrailHandspike.Affordance,
  LongImplementDrawDimension
> {
  const build = { ...STAGE_TRAIL_HANDSPIKE_BUILD, ...params.build };
  const colors = { ...STAGE_TRAIL_HANDSPIKE_COLORS, ...params.colors };
  const length = quantity<LongImplementDrawDimension>("length");
  const footLength = quantity<LongImplementDrawDimension>("footLength");
  const largest = scaled<LongImplementDrawDimension>(
    0.5,
    quantity("largestDiameter"),
  );
  const upper = scaled<LongImplementDrawDimension>(
    0.5,
    quantity("upperDiameter"),
  );
  const lever: IStageImplementRod = {
    id: "lever",
    color: colors.lever,
    density: MATERIAL_DENSITIES.hickory,
    radius: largest,
    top: upper,
    height: difference(length, footLength),
  };
  const implement = declareStageFieldImplement({
    id: params.id,
    location: params.location,
    name: "trailHandspike",
    draw,
    rods: [
      {
        id: "foot",
        color: colors.lever,
        density: MATERIAL_DENSITIES.hickory,
        radius: scaled(0.5, quantity("lowerDiameter")),
        top: largest,
        height: footLength,
      },
      lever,
    ],
    held: lever,
    mass: { dimension: "mass" },
  });
  // The stop's far side lies at its stated height.
  const pin = difference<LongImplementDrawDimension>(
    quantity("stopHeight"),
    scaled<LongImplementDrawDimension>(0.5, build.stop),
  );
  return {
    ...implement,
    parts: [
      ...implement.parts,
      {
        id: "stop",
        shape: {
          type: "strut",
          radius: scaled<LongImplementDrawDimension>(0.5, build.stop),
          from: { part: null, offset: { y: pin } },
          to: {
            part: null,
            offset: { y: pin, z: sum(largest, quantity("stopReach")) },
          },
        },
        color: colors.iron,
        density: MATERIAL_DENSITIES.wroughtIron,
      },
      {
        ...roundPart<LongImplementDrawDimension>(
          "strap",
          sum(upper, build.plate),
          build.strap,
          colors.iron,
          upper,
        ),
        density: MATERIAL_DENSITIES.wroughtIron,
      },
      {
        id: "ring",
        shape: { type: "torus", radius: build.ring, tube: build.bar },
        color: colors.iron,
        density: MATERIAL_DENSITIES.wroughtIron,
      },
    ],
    // The stop is driven into the foot, and the strap is shrunk on the tapered lever.
    fits: [
      { parts: ["foot", "stop"], depth: largest },
      { parts: ["lever", "strap"], depth: difference(largest, upper) },
      { parts: ["lever", "strap", "ring"], depth: build.bar },
    ],
    connections: [
      ...(implement.connections ?? []),
      {
        parent: { part: null, offset: { y: difference(length, build.strapInset) } },
        child: { part: "strap" },
      },
      {
        // Hangs in the plane through the lever's axis, its bar on the strap.
        parent: {
          part: "strap",
          align: { y: "center", z: "max" },
          offset: { z: build.ring },
          turn: { z: 90 },
        },
        child: { part: "ring" },
      },
    ],
  };
}
