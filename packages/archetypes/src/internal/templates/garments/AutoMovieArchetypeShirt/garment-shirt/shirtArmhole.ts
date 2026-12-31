import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/**
 * The armhole of one face, from the underarm over its hollow and its pitch to
 * the shoulder's `tip`, which `shirtNeck` states with the `neck`.
 *
 * The points read the figures `underarm`, `pitchLevel`, `upperLevel`,
 * `tipLength`, `<side>.pitch` and `<side>.chest.<face>`, which `declareShirt`
 * states. A front reads `deeper` besides, what its pitch is cut deeper than the
 * block's.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the steps of its body
 *   block
 */
export function shirtArmhole(props: {
  side: "left" | "right";
  face: "front" | "back";
  depth: IAutoMovieGarmentDeclaration.Formula;
}): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { side, face, depth } = props;
  const figure = (
    plus: Readonly<Record<string, number>>,
  ): IAutoMovieGarmentDeclaration.Coordinate => ({ at: 0, plus });
  const x = figure({ [`${side}.pitch`]: 1 });
  const moved = figure({
    [`${side}.pitch`]: 1,
    ...(face === "front" ? { deeper: -1 } : {}),
  });
  const underarm = figure({ underarm: 1 });
  const pitch = figure({ pitchLevel: 1 });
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
    {
      type: "point",
      id: "underarm",
      x: figure({ [`${side}.chest.${face}`]: 1 }),
      y: underarm,
    },
    // 151-159, from the pitch of 141-146.
    { type: "point", id: "hollowCorner", x, y: underarm },
    {
      type: "shift",
      id: "hollowRay",
      from: "hollowCorner",
      degrees: 45,
      length: typeof depth === "number" ? depth : figure({ depth: 1 }),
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
    { type: "point", id: "pitch", x: moved, y: pitch },
    {
      type: "shift",
      id: "pitchBefore",
      from: "pitch",
      degrees: -90,
      length: distance("y", "hollow", "pitch", 1 / 2),
    },
    {
      type: "point",
      id: "pitchAfter",
      x: moved,
      y: figure({ upperLevel: 1 }),
    },
    // 181-183.
    {
      type: "toward",
      id: "tipAim",
      from: "tip",
      to: "neck",
      length: figure({ tipLength: 1 }),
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
