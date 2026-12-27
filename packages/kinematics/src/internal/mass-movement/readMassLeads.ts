import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelFrame } from "./ILevelFrame";
import type { IMassLed } from "./IMassLed";
import type { IMassStretch } from "./IMassStretch";

const UP: Vector = { x: 0, y: 1, z: 0 };
const LEVEL: readonly Vector[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Tell what the contacts without a joint to the root settle of a mass over one stretch, the strongest last. */
export function readMassLeads(
  { law, source: { leads } }: Pick<IMassStretch, "law" | "source">,
  frame: ILevelFrame,
): readonly IMassLed[] {
  if (law !== "borne") return [];
  return (leads ?? []).map(
    ({ way, open }: AutoMovieKinematicsMassMovement.ILead): IMassLed => ({
      ...directionsOf(open.map(frame.enter)),
      read: (second, side) => {
        const [place, rate]: readonly [Float64Array, Float64Array] = [
          new Float64Array(3),
          new Float64Array(3),
        ];
        Cubic.readStagedCurve(way, second, side, place, rate);
        return {
          place: frame.enter({ x: place[0]!, y: place[1]!, z: place[2]! }),
          rate: frame.enter({ x: rate[0]!, y: rate[1]!, z: rate[2]! }),
        };
      },
    }),
  );
}

/** Part of a direction below which it counts as none. */
const ASIDE: number = 1e-6;

/** Split what is square to the open directions into level directions and one that has an upright part. */
function directionsOf(
  [one, other]: readonly Vector[],
): Pick<IMassLed, "level" | "upright"> {
  if (!one) return { level: LEVEL, upright: UP };
  if (other) {
    const held: Vector = V.cross(one, other);
    return Math.abs(held.y) > ASIDE
      ? { level: [], upright: held }
      : { level: [V.normalize({ ...held, y: 0 })], upright: null };
  }
  const across: Vector = V.cross(one, UP);
  if (V.length(across) <= ASIDE) return { level: LEVEL, upright: null };
  return {
    level: [V.normalize(across)],
    upright: V.addScaled(UP, one, -one.y),
  };
}
