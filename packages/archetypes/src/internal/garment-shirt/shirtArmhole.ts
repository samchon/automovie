import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { BRIAN_BLOCK } from "./BRIAN_BLOCK";

/**
 * The armhole of one face, from the underarm over its hollow and its pitch to
 * the shoulder's `tip`, which `shirtNeck` states with the `neck`.
 *
 * The steps follow `designs/brian/src/base.mjs` of freesewing/freesewing
 * `8a8de5a271` (MIT, Joost De Cock).
 *
 * @param props.chest The finished width of this face at the underarm, from its
 *   centre line.
 * @param props.deeper What the pitch is cut deeper than the block's, zero on the
 *   back.
 */
export function shirtArmhole(props: {
  torso: number;
  depth: number;
  shoulder: number;
  chest: number;
  deeper: number;
}): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { torso, depth, shoulder, chest, deeper } = props;
  const x: number = shoulder * BRIAN_BLOCK.pitch;
  const underarm: number = torso - depth;
  const pitch: number = torso - depth / 2;
  const distance = (
    measure: "x" | "y",
    from: IAutoMovieGarmentDeclaration.Point,
    to: IAutoMovieGarmentDeclaration.Point,
    times: number,
  ): IAutoMovieGarmentDeclaration.Coordinate => ({
    at: 0,
    of: [{ measure, from, to, times }],
  });
  return [
    // 126-129.
    { type: "point", id: "underarm", x: chest, y: underarm },
    // 151-159, from the pitch of 141-146.
    { type: "point", id: "hollowCorner", x, y: underarm },
    {
      type: "shift",
      id: "hollowRay",
      from: "hollowCorner",
      degrees: 45,
      length: depth,
    },
    {
      type: "meet",
      id: "hollowChord",
      a: ["hollowCorner", "hollowRay"],
      b: ["underarm", { x, y: pitch }],
    },
    {
      type: "toward",
      id: "hollow",
      from: "hollowCorner",
      to: "hollowChord",
      fraction: 1 / 2,
    },
    // 160-168.
    {
      type: "toward",
      id: "underarmHandle",
      from: "underarm",
      to: "hollowCorner",
      fraction: 1 / 4,
    },
    {
      type: "shift",
      id: "hollowBefore",
      from: "hollow",
      degrees: -45,
      length: distance("y", "underarm", "hollow", 1 / 2),
    },
    {
      type: "shift",
      id: "hollowAfter",
      from: "hollow",
      degrees: 135,
      length: distance("x", "hollowCorner", "hollow", 1),
    },
    // 141-146 and 169-178, moved in by 222-226.
    { type: "point", id: "pitch", x: x - deeper, y: pitch },
    {
      type: "shift",
      id: "pitchBefore",
      from: "pitch",
      degrees: -90,
      length: distance("y", "hollow", "pitch", 1 / 2),
    },
    { type: "point", id: "pitchAfter", x: x - deeper, y: torso - depth / 4 },
    // 181-183.
    {
      type: "toward",
      id: "tipAim",
      from: "tip",
      to: "neck",
      length: depth / 2 / 5,
    },
    {
      type: "rotate",
      id: "tipHandle",
      point: "tipAim",
      about: "tip",
      degrees: 90,
    },
  ];
}
