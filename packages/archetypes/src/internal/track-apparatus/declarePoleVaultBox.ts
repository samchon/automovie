import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeHighJump } from "../../sport/equipment/AutoMovieArchetypeHighJump";

/**
 * The box a pole is planted in: a floor that slopes from the runway at the box's
 * front down to the stop board's foot, and the stop board from there up to the
 * zero line at the origin. Both are as wide as the box's mean, their inside
 * faces on those lines, and the socket lies at the foot.
 */
export function declarePoleVaultBox(
  values: Readonly<
    Partial<Record<AutoMovieArchetypeHighJump.Dimension, number>>
  >,
): Required<
  Pick<
    IAutoMovieModelDeclaration<AutoMovieArchetypeHighJump.Affordance>,
    "parts" | "sites"
  >
> {
  const { boxLength, boxFloor, boxDepth, boxWidth, boxEnd } =
    values as Readonly<Record<AutoMovieArchetypeHighJump.Dimension, number>>;
  const front: IAutoMovieModelAnchor = {
    part: null,
    offset: { z: -boxLength },
  };
  // The floor's length along its slope from the front, at the box's depth.
  const foot: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: { part: null, offset: { y: -boxDepth, z: -boxLength } },
      toward: { x: 0, y: 0, z: 1 },
      stop: { distance: boxFloor, from: front },
    },
  };
  function plate(
    id: string,
    from: IAutoMovieModelAnchor,
    to: IAutoMovieModelAnchor,
  ): IAutoMovieModelElement {
    return {
      id,
      color: "#4a4d52",
      shape: {
        type: "strut",
        section: {
          width: (boxWidth + boxEnd) / 2,
          depth: AutoMovieArchetypeHighJump.PLATE,
          across: { x: 1, y: 0, z: 0 },
          align: { z: "min" },
        },
        from,
        to,
      },
    };
  }
  return {
    parts: [
      plate("box-floor", front, foot),
      plate("box-stop", foot, { part: null }),
    ],
    sites: [{ id: "box", kind: "socket", at: foot }],
  };
}
