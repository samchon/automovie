import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

/**
 * The box a pole is planted in: a floor that slopes from the runway at the box's
 * front down to the stop board's foot and narrows with it, the stop board from
 * there up to the zero line at the origin, widening as it rises, and a side on
 * either hand that fills the triangle between them and the runway. Every inside
 * face runs through the rule's own corners, with the plates' thickness behind
 * it, and the socket lies at the foot.
 */
export function declarePoleVaultBox(color: string): Required<
  Pick<
    IAutoMovieModelDeclaration<
      AutoMovieArchetypeHighJump.Affordance,
      AutoMovieArchetypeHighJump.Dimension
    >,
    "parts" | "sites"
  >
> {
  const plateThickness = quantity<Dimension>("plateThickness");
  const back = scaled(-1, quantity("boxLength"));
  const sunk = scaled(-1, quantity("boxDepth"));
  // The floor's length along its slope from the front, at the box's depth.
  const cast = {
    from: { part: null, offset: { y: sunk, z: back } },
    toward: { x: 0, y: 0, z: 1 },
    stop: {
      distance: quantity("boxFloor"),
      from: { part: null, offset: { z: back } },
    },
  } as const;
  /** A corner of an inside face, and the same one moved behind the face. */
  type Shift = Readonly<{ x?: Value; y?: Value; z?: Value }>;
  const corner = (
    width: Value,
    side: number,
    start: Anchor,
    along: Value,
    { x = 0, y = 0, z = 0 }: Shift = {},
  ): Anchor => ({
    ...start,
    offset: {
      x: { operator: "+", left: scaled(scaled<Dimension>(side, 0.5), width), right: x },
      y,
      z: { operator: "+", left: along, right: z },
    },
  });
  const front = (side: number, shift?: Shift): Anchor =>
    corner(quantity("boxWidth"), side, { part: null }, back, shift);
  const foot = (side: number, shift?: Shift): Anchor =>
    corner(quantity("boxEnd"), side, { part: null, cast }, 0, shift);
  const top = (side: number, shift?: Shift): Anchor =>
    corner(quantity("boxTop"), side, { part: null }, 0, shift);
  const plate = (id: string, points: readonly Anchor[]): Part => ({
    id,
    color,
    shape: { type: "convex", points },
  });
  const sides = [
    { name: "left", side: 1 },
    { name: "right", side: -1 },
  ] as const;
  const both = (at: (side: number) => readonly Anchor[]): readonly Anchor[] =>
    sides.flatMap(({ side }) => at(side));
  const under: Shift = { y: scaled(-1, plateThickness) };
  const behind: Shift = { z: plateThickness };
  return {
    parts: [
      plate(
        "box-floor",
        both((side) => [
          front(side),
          front(side, under),
          foot(side),
          foot(side, under),
        ]),
      ),
      plate(
        "box-stop",
        both((side) => [
          foot(side),
          foot(side, behind),
          top(side),
          top(side, behind),
        ]),
      ),
      ...sides.map(({ name, side }) => {
        const outside: Shift = { x: scaled(side, plateThickness) };
        return plate(`box-side-${name}`, [
          front(side),
          front(side, outside),
          foot(side),
          foot(side, outside),
          top(side),
          top(side, outside),
        ]);
      }),
    ],
    sites: [{ id: "box", at: { part: null, cast } }],
  };
}
type Dimension = AutoMovieArchetypeHighJump.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
