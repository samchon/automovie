import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing, IAutoMovieVector2 } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import type { AutoMovieArchetypeKendoDo } from "../../models/sport/equipment/AutoMovieArchetypeKendoDo";
import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ClubDimension } from "../stage-prop-geometry/ClubDimension";
import { woundGrip } from "./woundGrip";

type Drawings<D extends string> = readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[];
type Length<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
type Point<D extends string> = IAutoMovieModelDeclaration.IBind<IAutoMovieVector2, D>;

/** A quarter of a round corner from its first side to its second. */
const QUARTER = [[1, 0], [0.9239, 0.3827], [0.7071, 0.7071], [0.3827, 0.9239], [0, 1]] as const;

/** Half a turn from +X over +Y to -X. */
const HALF = [
  ...QUARTER.slice(0, 4),
  ...QUARTER.map(([u, v]) => [-v, u] as const),
] as const;

/** A plate seen along Z whose outline draws in toward both of its faces. */
function plate<D extends string>(
  depth: Length<D>,
  edge: readonly (readonly [at: number, inset: number])[],
  outline: (inset: number) => Point<D>[],
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>["form"] {
  return Sketch.sweep<D>({
    correspondence: "parameter",
    spine: {
      points: [{ x: 0, y: 0, z: scaled(-0.5, depth) }, { x: 0, y: 0, z: scaled(0.5, depth) }],
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: edge.map(([at, inset]) => ({ at, section: { type: "polygon", points: outline(inset) } })),
  });
}

/** One turned-up end of a skateboard: its root, two sides and two round corners. */
function kick(run: AutoMovieArchetypeSkateboard.Free): Drawings<AutoMovieArchetypeSkateboard.Dimension>[number]["form"] {
  type D = AutoMovieArchetypeSkateboard.Dimension;
  const [width, thickness, corner] = [quantity<D>("width"), quantity<D>("thickness"), quantity<D>("corner")];
  return plate<D>(thickness, [[0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25]], (inset) => {
    const half = difference(scaled(0.5, width), scaled(inset, thickness));
    const round = difference(corner, scaled(inset, thickness));
    const inward = difference(scaled(0.5, width), corner);
    const rise = difference(quantity<D>(run), corner);
    const right = QUARTER.map(([u, v]): Point<D> => ({
      x: sum(inward, scaled(u, round)), y: sum(rise, scaled(v, round)),
    }));
    return [
      { x: half, y: 0 }, ...right,
      ...[...right].reverse().map(({ x, y }): Point<D> => ({ x: scaled(-1, x as Length<D>), y })),
      { x: scaled(-1, half), y: 0 },
    ];
  });
}

const BASEBALL_BAT = (() => {
  type D = ClubDimension;
  const [length, thick, end, tip] =
    [quantity<D>("length"), scaled(0.5, quantity<D>("diameter")), scaled(0.5, quantity<D>("tipDiameter")), quantity<D>("tipLength")];
  return [{
    part: "barrel",
    // The barrel turns round into its tip, whose middle is cupped out.
    form: Sketch.revolve<D>([
      { x: thick, y: difference(length, quantity<D>("barrelLength")) },
      ...QUARTER.map(([out, up]): Point<D> => ({
        x: sum(end, scaled(out, difference(thick, end))), y: sum(difference(length, tip), scaled(up, tip)),
      })),
      { x: scaled(0.8, end), y: length }, { x: scaled(0.6, end), y: difference(length, scaled(0.3, end)) },
      { x: 0, y: difference(length, scaled(0.5, end)) },
    ]),
  }] satisfies Drawings<D>;
})();

const DISCUS = (() => {
  type D = AutoMovieArchetypeDiscus.Dimension;
  const [thickness, rim] = [quantity<D>("thickness"), quantity<D>("rim")];
  const flat = scaled(0.5, quantity<D>("flat"));
  const seat = scaled(0.5, difference(quantity<D>("diameter"), rim));
  const [middle, half] = [scaled(0.5, thickness), scaled(0.5, rim)];
  return [{
    part: "disc",
    // A plate is let into the middle of each side, and the wood is cut back beside the metal rim.
    form: Sketch.revolve<D>([
      { x: 0, y: scaled(0.04, thickness) }, { x: scaled(0.7, flat), y: scaled(0.04, thickness) },
      { x: scaled(0.74, flat), y: 0 }, { x: flat, y: 0 },
      { x: scaled(0.996, seat), y: difference(middle, half) }, { x: scaled(0.996, seat), y: sum(middle, half) },
      { x: flat, y: thickness }, { x: scaled(0.74, flat), y: thickness },
      { x: scaled(0.7, flat), y: scaled(0.96, thickness) }, { x: 0, y: scaled(0.96, thickness) },
    ]),
  }] satisfies Drawings<D>;
})();

const GOLF_TEE = (() => {
  type D = AutoMovieArchetypeGolfTee.Dimension;
  const [height, stem, head, seat, lip, flare, width] =
    [quantity<D>("height"), quantity<D>("stem"), quantity<D>("head"), quantity<D>("seat"), quantity<D>("lip"),
      quantity<D>("flare"), quantity<D>("lipWidth")];
  const swell: Length<D> = {
    operator: "/", left: { operator: "*", left: difference(head, stem), right: flare }, right: sum(flare, lip),
  };
  const brim = sum(stem, swell);
  return [
    {
      part: "tee",
      // The shank runs into the cup in one hollow curve.
      form: Sketch.revolve<D>(([[-1, 0], [0, 0], [0.35, 0.1], [0.6, 0.28], [0.8, 0.58], [1, 1]] as const).map(([up, out]) => ({
        x: out === 0 ? stem : sum(stem, scaled(out, swell)),
        y: up < 0 ? 0 : difference(height, scaled(1 - up, flare)),
      }))),
    },
    {
      part: "lip",
      form: Sketch.revolve<D>([
        { x: brim, y: 0 }, { x: head, y: scaled(0.7, lip) }, { x: difference(head, scaled(0.2, width)), y: lip },
        { x: difference(head, scaled(0.8, width)), y: lip }, { x: difference(head, width), y: scaled(0.8, lip) },
        { x: seat, y: 0 }, { x: brim, y: 0 },
      ]),
    },
  ] satisfies Drawings<D>;
})();

const KENDO_DO = (() => {
  type D = AutoMovieArchetypeKendoDo.Dimension;
  const [half, wrap, pad] = [scaled(0.5, quantity<D>("width")), quantity<D>("wrap"), quantity<D>("padThickness")];
  return [{
    part: "plate",
    // A binding stands round the two long edges of the lacquered plate.
    form: plate<D>(quantity<D>("plateHeight"), [[0, 0], [0.05, 0], [0.055, 0.14], [0.945, 0.14], [0.95, 0], [1, 0]], (inset) => {
      const arc = (within: number) => HALF.map(([u, v]): Point<D> => ({
        x: scaled(u, difference(half, scaled(within, pad))), y: scaled(v, difference(wrap, scaled(within, pad))),
      }));
      return [...arc(inset), ...arc(1 - inset).reverse()];
    }),
  }] satisfies Drawings<D>;
})();

const POLO_MALLET = (() => {
  type D = AutoMovieArchetypePoloMallet.Dimension;
  const across = quantity<D>("gripDiameter");
  return [{
    part: "grip", form: woundGrip(12)<D>({ size: { x: across, y: quantity<D>("gripLength"), z: across } }),
  }] satisfies Drawings<D>;
})();

const VAULTING_TABLE = (() => {
  type D = AutoMovieArchetypeVaultingTable.Dimension;
  const [half, top, nose, drop] =
    [scaled(0.5, quantity<D>("length")), quantity<D>("topThickness"), quantity<D>("noseLength"), quantity<D>("noseDrop")];
  return [{
    part: "top",
    // The padding is rolled over both long sides, with a seam along the middle of each.
    form: plate<D>(quantity<D>("width"), [[0, 0.16], [0.02, 0.07], [0.05, 0.02], [0.09, 0], [0.91, 0], [0.95, 0.02], [0.98, 0.07], [1, 0.16]], (inset) => {
      const drawn = scaled(inset, top);
      const inner = difference(half, drawn);
      return [
        { x: scaled(-1, inner), y: drawn }, { x: inner, y: drawn }, { x: inner, y: difference(top, drawn) },
        ...[...QUARTER].reverse().map(([u, v]): Point<D> => ({
          x: difference(difference(nose, half), scaled(u, difference(nose, drawn))),
          y: sum(difference(top, drop), scaled(v, difference(drop, drawn))),
        })),
      ];
    }),
  }] satisfies Drawings<D>;
})();

const SKATEBOARD = [
  { part: "nose-kick", form: kick("nose") },
  { part: "tail-kick", form: kick("tail") },
] satisfies Drawings<AutoMovieArchetypeSkateboard.Dimension>;

/** Forms of the parts that are more than one straight cell, stated by the measures of their families. */
export const SPORT_DRAWINGS: Readonly<{
  baseballBat: Drawings<ClubDimension>;
  discus: Drawings<AutoMovieArchetypeDiscus.Dimension>;
  golfTee: Drawings<AutoMovieArchetypeGolfTee.Dimension>;
  kendoDo: Drawings<AutoMovieArchetypeKendoDo.Dimension>;
  poloMallet: Drawings<AutoMovieArchetypePoloMallet.Dimension>;
  skateboard: Drawings<AutoMovieArchetypeSkateboard.Dimension>;
  vaultingTable: Drawings<AutoMovieArchetypeVaultingTable.Dimension>;
}> = {
  baseballBat: BASEBALL_BAT,
  discus: DISCUS,
  golfTee: GOLF_TEE,
  kendoDo: KENDO_DO,
  poloMallet: POLO_MALLET,
  skateboard: SKATEBOARD,
  vaultingTable: VAULTING_TABLE,
};
