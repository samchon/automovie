import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadDome,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_DOME_LAYERS } from "../head-dome/HUMAN_HEAD_DOME_LAYERS";
import { HUMAN_HEAD_DOME_ORDER } from "../head-dome/HUMAN_HEAD_DOME_ORDER";
import { HUMAN_HEAD_DOME_SAMPLES } from "../head-dome/HUMAN_HEAD_DOME_SAMPLES";
import { humanHeadSourceAxisOf } from "../head-source-axis/humanHeadSourceAxisOf";

/**
 * Close the alar lobule from the nasal axis to alare.
 *
 * Sections stay parallel to the sagittal plane. The nominal profile is
 * an ellipse in transverse station and each radial support. Its centre
 * follows the chord from the buried pole to alare. A cylindrical stem
 * would expose its open end where the footprint overhangs the dorsum.
 */
export function humanHeadNoseAlaPart(
  dome: Omit<IAutoMovieHumanHeadDome.IDome, "host">,
  root: AutoMovieVector3Tuple,
): IAutoMovieViewPart {
  const { name, along, outward, height, origin, extents } = dome;
  const stations: number[] = Array.from(
    { length: HUMAN_HEAD_DOME_LAYERS + 1 },
    (_: unknown, i: number): number => (height * i) / HUMAN_HEAD_DOME_LAYERS,
  );
  const scale: number[] = stations.map((s: number): number =>
    Math.sqrt(1 - (2 * s / height - 1) ** 2),
  );
  function outline(index: number, sign: number): IAutoMovieViewPart.IOutline {
    return {
      knots: stations.map(
        (station: number, i: number): IAutoMovieViewPart.IKnot => ({
          site: `${name}.${i}`,
          station,
          value: sign * extents[index]! * scale[i]!,
        }),
      ),
    };
  }
  function coordinate(i: number): IAutoMovieViewPart.IOutline {
    return {
      knots: stations.map((
        station: number,
        j: number,
      ): IAutoMovieViewPart.IKnot => ({
        site: `${name}.axis.${j}`,
        station,
        value: root[i]! + (origin[i]! - root[i]!) * station / height + outward[i]! * station,
      })),
    };
  }
  return {
    name,
    axis: humanHeadSourceAxisOf(
      { x: coordinate(0), y: coordinate(1), z: coordinate(2) },
      along,
      [outward[2] * along[1], -outward[2] * along[0], 0],
    ),
    stations,
    front: { positive: outline(0, 1), negative: outline(2, -1) },
    side: { positive: outline(1, 1), negative: outline(3, -1) },
    fullness: {
      kind: "shoulder",
      shoulder: {
        knots: [
          { site: `${name}.root`, station: 0, value: dome.shoulder },
          { site: `${name}.alare`, station: height, value: dome.shoulder },
        ],
      },
    },
    pole: "both",
    order: HUMAN_HEAD_DOME_ORDER,
    samples: HUMAN_HEAD_DOME_SAMPLES,
  };
}
