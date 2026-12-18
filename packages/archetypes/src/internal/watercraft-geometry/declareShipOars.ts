import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../vehicles/water/AutoMovieArchetypeScenicShip";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { SCENIC_SHIP_BENCH } from "./SCENIC_SHIP_BENCH";
import { SCENIC_SHIP_PASSAGE } from "./SCENIC_SHIP_PASSAGE";

/**
 * An oared ship's benches, inside the walkways, and its fixed oars, which start
 * outside them and hang clear of the water.
 */
export function declareShipOars(
  d: Readonly<Record<AutoMovieArchetypeScenicShip.Dimension, number>>,
): {
  parts: IAutoMovieModelElement[];
  connections: IAutoMovieModelConnection[];
  sites: IAutoMovieModelSite<AutoMovieArchetypeScenicShip.Affordance>[];
} {
  const bench = SCENIC_SHIP_BENCH;
  const { width, rail, radius } = SCENIC_SHIP_PASSAGE;
  const half: number = sumArchetypeTerms([0.5, d.beam]);
  const wood = { color: "#ad7d4e" };
  const rows = ([0, 1, 2, 3] as const).flatMap((index) =>
    (
      [
        ["port", 1],
        ["starboard", -1],
      ] as const
    ).map(([label, side]) => {
      const z: number = sumArchetypeTerms([
        [-0.19, -0.09, 0.09, 0.19][index]!,
        d.length,
      ]);
      const place = (
        x: number,
        y: number,
        aft: number = 0,
      ): IAutoMovieModelAnchor => ({
        part: null,
        offset: {
          x: sumArchetypeTerms([side, x]),
          y,
          z: sumArchetypeTerms([1, z], [-aft]),
        },
      });
      return {
        id: `rower-${label}-${index}` as const,
        seat: place(
          sumArchetypeTerms([1, half], [-width - bench.width / 2]),
          sumArchetypeTerms([1, d.freeboard], [bench.height]),
        ),
        // The oar rests on its stanchion's middle.
        lock: { part: `oar-stanchion-rower-${label}-${index}` },
        blade: place(sumArchetypeTerms([1, half], [1.2]), 0.16, 0.25),
        foot: place(half, d.freeboard),
        head: place(half, sumArchetypeTerms([1, d.freeboard], [rail])),
      };
    }),
  );
  const boxes = declareBoxes(
    rows.flatMap(({ id, seat, blade }): IBoxRow[] => [
      {
        id: `bench-${id}`,
        size: [bench.width, bench.thickness, bench.depth],
        on: seat,
        by: { y: "max" },
        surface: "wood",
        ...wood,
      },
      {
        id: `bench-support-${id}`,
        size: [
          bench.width * 0.55,
          bench.height - bench.thickness,
          bench.depth * 0.5,
        ],
        on: { part: `bench-${id}`, align: { y: "min" } },
        by: { y: "max" },
        color: "#715338",
      },
      {
        id: `blade-${id}`,
        size: [0.38, 0.07, 0.17],
        on: blade,
        ...wood,
      },
    ]),
  );
  return {
    parts: [
      ...boxes.parts,
      ...declareBars(
        rows.flatMap(({ id, lock, blade, foot, head }) => [
          { id: `oar-${id}`, radius: 0.025, from: lock, to: blade, ...wood },
          {
            id: `oar-stanchion-${id}`,
            radius,
            from: foot,
            to: head,
            color: "#beac8d",
          },
        ]),
      ),
    ],
    connections: boxes.connections,
    sites: rows.map(({ id }) => ({
      id,
      kind: "seat",
      at: {
        part: `bench-${id}`,
        align: { y: "max", z: "min" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
      },
      width: bench.width,
      depth: bench.depth,
    })),
  };
}
