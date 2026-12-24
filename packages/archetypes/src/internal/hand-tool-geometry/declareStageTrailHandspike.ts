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
    color: HICKORY,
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
        color: HICKORY,
        density: MATERIAL_DENSITIES.hickory,
        radius: scaled(0.5, quantity("lowerDiameter")),
        top: largest,
        height: footLength,
      },
      lever,
    ],
    held: lever,
    face: "normal",
    mass: { dimension: "mass" },
  });
  // The stop's far side lies at its stated height.
  const pin = difference<LongImplementDrawDimension>(
    quantity("stopHeight"),
    0.5 * STOP,
  );
  return {
    ...implement,
    parts: [
      ...implement.parts,
      {
        id: "stop",
        shape: {
          type: "strut",
          radius: 0.5 * STOP,
          from: { part: null, offset: { y: pin } },
          to: {
            part: null,
            offset: { y: pin, z: sum(largest, quantity("stopReach")) },
          },
        },
        color: IRON,
        density: MATERIAL_DENSITIES.wroughtIron,
      },
      {
        ...roundPart<LongImplementDrawDimension>(
          "strap",
          sum(upper, PLATE),
          STRAP,
          IRON,
          upper,
        ),
        density: MATERIAL_DENSITIES.wroughtIron,
      },
      {
        id: "ring",
        shape: { type: "torus", radius: RING, tube: BAR },
        color: IRON,
        density: MATERIAL_DENSITIES.wroughtIron,
      },
    ],
    connections: [
      ...(implement.connections ?? []),
      {
        parent: { part: null, offset: { y: difference(length, 2 * STRAP) } },
        child: { part: "strap" },
      },
      {
        // Hangs in the plane through the lever's axis, its bar on the strap.
        parent: {
          part: "strap",
          align: { y: "center", z: "max" },
          offset: { z: RING },
          turn: { z: 90 },
        },
        child: { part: "ring" },
      },
    ],
  };
}
const HICKORY: string = "#b98d5b";

const IRON: string = "#4a4d52";
/**
 * Authored sizes of the irons, which the manual names without a measure,
 * metres: the stop's thickness, the strap's plate and its width, and the ring's
 * bar and its opening.
 */
const STOP: number = 0.0127;
const PLATE: number = 0.003;
const STRAP: number = 0.03;
const BAR: number = 0.004;

const RING: number = 0.022;
