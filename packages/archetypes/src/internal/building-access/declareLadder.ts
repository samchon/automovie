import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { touching } from "../contact-surfaces/touching";
import { LADDER_COLOR } from "./LADDER_COLOR";

/**
 * Two round rails with rungs between them, one spacing apart from one spacing
 * above the feet to one below the rails' tops.
 *
 * A leaning ladder turns toward `-Z` until unit working length meets the plane
 * `z = -0.25` (29 CFR 1926.1053(b)(5)(i): foot one quarter of working length
 * from the wall).
 */
export function declareLadder(
  params: AutoMovieArchetypeLadder.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeLadder.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLadder.Affordance,
  AutoMovieArchetypeLadder.Dimension
> {
  type Node<T> = IAutoMovieModelDeclaration.INode<
    T,
    AutoMovieArchetypeLadder.Dimension
  >;
  type Anchor = IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelAnchor,
    AutoMovieArchetypeLadder.Dimension
  >;
  type Length = IAutoMovieModelDeclaration.IBind<
    number,
    AutoMovieArchetypeLadder.Dimension
  >;
  const { kind, id = "ladder", location } = params;
  const leaning: boolean = kind === "leaning";
  const rungs = { dimension: "rungs" } as const;
  const spacing = { dimension: "spacing" } as const;
  const width = { dimension: "width" } as const;
  const rungDiameter = { dimension: "rungDiameter" } as const;
  const mass = { dimension: "mass" } as const;

  // The rails run one spacing past the last rung.
  const length: Length = {
    operator: "*",
    left: { operator: "+", left: rungs, right: 1 },
    right: spacing,
  };
  const top: Length = { operator: "*", left: -1, right: length };
  const radius: Length = { operator: "*", left: 0.5, right: rungDiameter };
  const color: string = params.color ?? LADDER_COLOR;

  // 29 CFR 1926.1053(b)(5)(i): foot at one quarter of working length from the wall.
  const wallPlane: IAutoMovieModelAnchor = {
    part: null,
    offset: { z: -0.25 },
    facing: { out: { x: 0, y: 0, z: 1 } },
  };
  const railTurn = leaning
    ? ({
        until: {
          about: { x: 1, y: 0, z: 0 },
          point: { x: 0, y: 0, z: -1 },
          plane: wallPlane,
        },
      } as const)
    : ({ turn: { x: 90 } } as const);
  const repeatTurn = leaning
    ? ({
        until: {
          about: { x: 1, y: 0, z: 0 },
          point: { x: 0, y: 0, z: 1 },
          plane: wallPlane,
          within: { min: 180, max: 270 },
        },
      } as const)
    : ({ turn: { x: 270 } } as const);

  /** A point of the ladder's plane, whose `+Y` faces the climber and `-Z` runs up. */
  const on = (across: Length, z: Length): Anchor => ({
    part: null,
    ...railTurn,
    reach: { x: across, z },
  });
  // A rail's axis lies one radius outside the clear width.
  const beside = (side: 1 | -1): Length => ({
    operator: "*",
    left: 0.5 * side,
    right: { operator: "+", left: width, right: rungDiameter },
  });
  const sides = [
    { name: "left", across: beside(1) },
    { name: "right", across: beside(-1) },
  ] as const;
  const end = (side: 1 | -1): Length => ({
    operator: "*",
    left: 0.5 * side,
    right: width,
  });

  return {
    type: "model",
    id,
    location,
    name: `${kind} ladder`,
    draw,
    parts: [
      ...sides.map(
        ({ name, across }): Node<IAutoMovieModelElement> => ({
          id: `rail-${name}`,
          color,
          shape: {
            type: "strut",
            radius,
            from: on(across, 0),
            to: on(across, top),
          },
        }),
      ),
      {
        id: "rung",
        color,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: end(-1) } },
          to: { part: null, offset: { x: end(1) } },
        },
      },
    ],
    // One rung a spacing above the feet, then one a spacing apart upward. The
    // frame is the ladder's plane turned over, so its `+Z` runs up the rails.
    repeats: [
      {
        parts: ["rung"],
        at: { part: null, ...repeatTurn, reach: { z: spacing } },
        course: { type: "line", along: "z", align: "min" },
        count: rungs,
        spacing,
        first: 1,
        mass,
        sites: touching([
          {
            id: "rung",
            kind: "bar",
            materialPart: "rung",
            symmetry: "round",
            at: { part: null, turn: { x: 180 } },
            grip: "power",
            aperture: rungDiameter,
            length: width,
          },
        ]),
      },
    ],
    sites: touching([
      ...sides.map(
        ({
          name,
        }): Node<IAutoMovieModelSite<AutoMovieArchetypeLadder.Affordance>> => ({
          id: `${name}Rail`,
          kind: "bar",
          symmetry: "round",
          at: {
            part: `rail-${name}`,
            axes: "model",
            facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
          },
          grip: "power",
          aperture: rungDiameter,
          length,
        }),
      ),
    ]),
    physics: { material: "aluminium" },
  };
}
