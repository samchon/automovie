import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { humanCrownReach } from "../head/mouth-construction/humanCrownReach";
import { HUMAN_MOUTH_PRIOR_LIP_THICKNESS } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_LIP_THICKNESS";

/**
 * Read how far one jaw's crowns and lip stand into the mouth.
 *
 * A crown rises from its neck to its edge. A molar or premolar is level across
 * its table, and an incisor or canine rises straight from both faces to its
 * edge. ESTIMATE: the lip is level from its inner side to the contact line and
 * falls from there on a quarter ellipse to its border with the skin. Its inner
 * side lies one lip thickness behind the front of the border. The contact line
 * runs straight from its middle to each corner of the mouth.
 *
 * Expressions move the lips from here. This reads the mouth at rest.
 *
 * @param mouth The mouth at rest, millimetres.
 * @param jaw The jaw whose side is read.
 * @returns The height of the wall at a place in the figure's frame, the greatest
 *   for the lower jaw and the least for the upper one. It is null where neither
 *   a crown nor the lip stands. Grid sampling can read the lip and each
 *   present crown separately within their projected bounds.
 */
export function readHumanMouthWall(
  mouth: Pick<
    IAutoMovieHumanOralAnatomy, "teeth" | "stomion" | "front" | "width" | "upper" | "lower" | "vermilion"
  >,
  jaw: IAutoMovieHumanToothPlacement["jaw"],
) {
  const side: 1 | -1 = jaw === "lower" ? 1 : -1;
  const crowns: IAutoMovieHumanToothPlacement[] = mouth.teeth.filter(
    (tooth) => tooth.jaw === jaw && !tooth.crown.missing,
  );
  const contact: number = mouth.stomion;
  const reach: number = jaw === "lower"
    ? mouth.stomion - mouth.lower
    : mouth.stomion + mouth.upper;
  const border: readonly AutoMovieVector3Tuple[] = mouth.vermilion?.[jaw] ?? [
    [mouth.front, reach, -mouth.width], [mouth.front, reach, mouth.width],
  ];
  const corner: number = Math.min(mouth.front, border[0]![0]);

  function crown(
    { neck, axis, along, out, crown: size }: IAutoMovieHumanToothPlacement,
    x: number,
    z: number,
  ): number | null {
    const [dx, dz]: [number, number] = [x - neck[0], z - neck[2]];
    if (Math.abs(dx * along[0] + dz * along[2]) > size.width / 2) return null;
    const across: number = dx * out[0] + dz * out[2];
    const half: number = size.depth / 2;
    if (Math.abs(across) > half) return null;
    const reach: number = humanCrownReach(size);
    const rise: number = axis[1] * reach;
    if (size.kind === "molar" || size.kind === "premolar")
      return neck[1] +
      rise;
    const edge: number = (axis[0] * out[0] + axis[2] * out[2]) * reach;
    return neck[1] +
      rise * Math.min((across + half) / (edge + half), (half - across) / (half - edge), 1);
  }

  function lip(x: number, z: number): number | null {
    const share: number = Math.abs(z) / mouth.width;
    if (share > 1) return null;
    let k: number = 0;
    while (k + 2 < border.length && border[k + 1]![2] < z) ++k;
    const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
      border[k]!,
      border[k + 1]!,
    ];
    const t: number = Math.max(
      0,
      Math.min(1, (z - from[2]) / (to[2] - from[2])),
    );
    const [front, low]: [number, number] = [
      from[0] + t * (to[0] - from[0]),
      from[1] + t * (to[1] - from[1]),
    ];
    const seam: number = Math.min(
      front,
      mouth.front + share * (corner - mouth.front),
    );
    if (x > front || x < front - HUMAN_MOUTH_PRIOR_LIP_THICKNESS) return null;
    if (x <= seam) return contact;
    return low +
      (contact -
      low) * Math.sqrt(1 - ((x - seam) / (front - seam)) * ((x - seam) / (front - seam)));
  }

  function read(x: number, z: number): number | null {
    let wall: number | null = lip(x, z);
    for (const tooth of crowns) {
      const height: number | null = crown(tooth, x, z);
      if (height !== null && (wall === null ||
        side * (height -
        wall) > 0))
        wall = height;
    }
    return wall;
  }
  return Object.assign(read, { lip, crown, crowns });
}
