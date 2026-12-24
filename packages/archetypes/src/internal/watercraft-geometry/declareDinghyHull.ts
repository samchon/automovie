import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DINGHY_DECK } from "./DINGHY_DECK";
import { DINGHY_PAINT } from "./DINGHY_PAINT";
import { DINGHY_SPARS } from "./DINGHY_SPARS";

type Dimension = AutoMovieArchetypeDinghy.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/** Clear width between the daggerboard and its case on each side, metres. */
const SLIDE: number = 0.004;

/** One cross-section of the hull, stated for one side. */
interface ISection {
  z: Expr;

  /** Half the beam at the rim. */
  half: Expr;

  /** The bottom over the water. */
  keel: Expr;

  /** Half the width of the strip along the middle, which the slot is cut in. */
  strip: Expr;
}

/**
 * The hull's two sides with their halves of the bottom, the strip that joins them
 * before and behind the daggerboard's slot, the slot's case, the board in it and
 * the cockpit floor.
 */
export function declareDinghyHull(): {
  parts: Part[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[];
} {
  const own = (name: Dimension): Expr => quantity<Dimension>(name);
  const length: Expr = own("length");
  const beam: Expr = own("beam");
  const bottom: Expr = scaled(-1, own("draft"));
  const case_: Expr = sum(scaled(0.5, own("boardThickness")), SLIDE);
  const slot: Expr = sum(case_, own("plank"));
  const middle = (z: Expr): ISection => ({
    z,
    half: scaled(0.5, beam),
    keel: bottom,
    strip: slot,
  });
  // A closing section, whose strip narrows with the hull.
  const closing = (z: Expr, half: Expr, keel: Expr): ISection => ({
    z,
    half,
    keel,
    strip: scaled(0.06, half),
  });
  const stern: ISection = closing(
    scaled(-0.5, length),
    scaled(0.39, beam),
    scaled(0.5, bottom),
  );
  const quarter: ISection = middle(scaled(-0.3, length));
  const shoulder: ISection = middle(scaled(0.17, length));
  const entry: ISection = closing(
    scaled(0.38, length),
    scaled(0.32, beam),
    scaled(0.625, bottom),
  );
  const bow: ISection = closing(
    scaled(0.5, length),
    scaled(0.014, beam),
    scaled(0.39, own("rim")),
  );
  const slotAft: Expr = difference(own("boardAhead"), sum(scaled(0.5, own("boardChord")), SLIDE));
  const slotFore: Expr = sum(own("boardAhead"), sum(scaled(0.5, own("boardChord")), SLIDE));
  const place = (sign: 1 | -1, x: Expr, y: Expr, z: Expr): Point => ({
    x: scaled(sign, x),
    y,
    z,
  });
  // From the rim over the chine to the middle strip, in one turning sense on
  // either side.
  const ordered = (sign: 1 | -1, points: Point[]): Point[] =>
    sign < 0 ? points : [...points].reverse();
  const outer = (sign: 1 | -1, { z, half, keel, strip }: ISection): Point[] =>
    ordered(sign, [
      place(sign, half, own("rim"), z),
      place(sign, scaled(0.76, half), sum(keel, own("bilge")), z),
      place(sign, scaled(0.44, half), keel, z),
      place(sign, strip, keel, z),
    ]);
  const inner = (sign: 1 | -1, { z, half, keel, strip }: ISection): Point[] => {
    const inside: Expr = sum(keel, own("plank"));
    return ordered(sign, [
      place(sign, scaled(0.94, half), own("rim"), z),
      place(sign, scaled(0.94 * 0.76, half), sum(inside, own("bilge")), z),
      place(sign, scaled(0.94 * 0.44, half), inside, z),
      place(sign, strip, inside, z),
    ]);
  };
  // The middle strip's section, from its left lower corner round.
  const strip = ({ z, keel, strip: half }: ISection): Point[] => {
    const inside: Expr = sum(keel, own("plank"));
    return [
      place(1, half, keel, z),
      place(-1, half, keel, z),
      place(-1, half, inside, z),
      place(1, half, inside, z),
    ];
  };
  const paint = { color: DINGHY_PAINT };
  const caseHeight: Expr = sum(own("draft"), own("trunkTop"));
  const caseLength: Expr = sum(own("boardChord"), 2 * SLIDE);
  const boxes = declareBoxes<Dimension>([
    ...([1, -1] as const).map((sign) => ({
      id: sign > 0 ? "trunk-left" : "trunk-right",
      size: [own("plank"), caseHeight, sum(caseLength, scaled(2, own("plank")))] as const,
      on: {
        part: null,
        offset: { x: scaled<Dimension>(sign, case_), y: bottom, z: own("boardAhead") },
      },
      by: { x: sign > 0 ? "min" : "max", y: "min" } as const,
      ...paint,
    })),
    ...(
      [
        ["trunk-fore", slotFore, "min"],
        ["trunk-aft", slotAft, "max"],
      ] as const
    ).map(([id, z, edge]) => ({
      id,
      size: [scaled<Dimension>(2, case_), caseHeight, own("plank")] as const,
      on: { part: null, offset: { y: bottom, z } },
      by: { y: "min", z: edge } as const,
      ...paint,
    })),
    {
      // Down through its case, with a head to lift it by over the case.
      id: "daggerboard",
      size: [
        own("boardThickness"),
        sum(sum(own("boardDepth"), caseHeight), 0.05),
        own("boardChord"),
      ],
      on: {
        part: null,
        offset: { y: difference(bottom, own("boardDepth")), z: own("boardAhead") },
      },
      by: { y: "min" },
      color: DINGHY_SPARS,
    },
  ]);
  // The floor follows the sides, inside them, and lets the case through.
  const floorAt = (z: Expr, share: number) =>
    [z, scaled<Dimension>(share, product("floorWidth", beam))] as const;
  const edge = [
    floorAt(scaled(-0.42, length), 0.42),
    floorAt(scaled(-0.3, length), 0.5),
    floorAt(scaled(0.17, length), 0.5),
    floorAt(scaled(0.2, length), 0.47),
  ];
  const hole: Expr = sum(slot, 0.001);
  return {
    parts: [
      ...([1, -1] as const).map((sign): Part => {
        const run: readonly ISection[] = [stern, quarter, shoulder, entry, bow];
        return {
          id: sign > 0 ? "shell-left" : "shell-right",
          shape: {
            type: "loft",
            outer: run.map((section) => outer(sign, section)),
            inner: run.map((section) => inner(sign, section)),
          },
          ...paint,
        };
      }),
      ...(
        [
          ["keel-aft", [stern, quarter, middle(slotAft)]],
          ["keel-fore", [middle(slotFore), shoulder, entry, bow]],
        ] as readonly (readonly [string, readonly ISection[]])[]
      ).map(
        ([id, run]): Part => ({
          id,
          shape: { type: "loft", outer: run.map(strip) },
          ...paint,
        }),
      ),
      // The transom and the stem close the ends across both sides.
      ...(
        [
          ["transom", stern, 1],
          ["stem", bow, -1],
        ] as const
      ).map(
        ([id, section, inward]): Part => ({
          id,
          shape: {
            type: "loft",
            outer: [section.z, sum(section.z, scaled(inward, own("plank")))].map((z) => {
              const rib: ISection = { ...section, z };
              return [
                ...outer(-1, rib).slice(0, 3),
                ...outer(1, rib).slice(1),
              ];
            }),
          },
          ...paint,
        }),
      ),
      {
        id: "cockpit",
        shape: {
          type: "extrusion",
          outer: [
            ...edge.map(([z, half]) => ({ x: half, y: z })),
            ...[...edge].reverse().map(([z, half]) => ({ x: scaled<Dimension>(-1, half), y: z })),
          ],
          holes: [
            (
              [
                [1, -1],
                [1, 1],
                [-1, 1],
                [-1, -1],
              ] as const
            ).map(([side, end]) => ({
              x: scaled<Dimension>(side, hole),
              y: sum<Dimension>(
                end > 0 ? slotFore : slotAft,
                scaled<Dimension>(end, sum(own("plank"), 0.001)),
              ),
            })),
          ],
          depth: own("floorBoard"),
        },
        color: DINGHY_DECK,
      },
      ...boxes.parts,
    ],
    connections: [
      ...boxes.connections,
      {
        // The outline's Y runs to the bow and its thickness hangs down.
        parent: { part: null, offset: { y: own("floorHeight") }, turn: { x: 90 } },
        child: { part: "cockpit", align: { z: "min" } },
      },
    ],
  };
}

/** A dimension that is a share of a length. */
function product(share: Dimension, whole: Expr): Expr {
  return { operator: "*", left: quantity<Dimension>(share), right: whole };
}
