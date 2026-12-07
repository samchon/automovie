import {
  AutoMovieEngineCurve,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieHumanArmF1Lines,
  IAutoMovieHumanHandPalm,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { IHumanHandPalmPhysicalPlane } from "./IHumanHandPalmPhysicalPlane";
import { humanHandPalmOpenTerminal } from "./humanHandPalmOpenTerminal";
import { humanHandPalmWorld } from "./humanHandPalmWorld";

/**
 * Continue the actual open clay boundary through a parallel archive span. The
 * first strip owns the existing boundary vertices; subsequent rows use the
 * original Bézier curves and only a measured terminal closes it.
 */
export function humanHandPalmAttachFixed(
  clay: IAutoMovieHumanArmF1Lines.IFixedMesh,
  sections: readonly IAutoMovieHumanHandPalm.IFixedSection[],
  observedRoot: readonly AutoMovieVector3Tuple[],
  frame: ReturnType<IAutoMovieViewAxis.IAxis["at"]>,
  terminal?: IAutoMovieHumanHandPalm.IFixedTerminal,
  coordinates?: IAutoMovieHumanHandPalm.IContourCoordinates,
): string {
  const { base, boundary }: ReturnType<typeof humanHandPalmOpenTerminal> = humanHandPalmOpenTerminal(
    clay,
    frame,
  );
  const count: number = boundary.length;
  const chart: IHumanHandPalmPhysicalPlane = {
    origin: frame.origin as AutoMovieVector3Tuple,
    u: frame.u as AutoMovieVector3Tuple,
    v: frame.v as AutoMovieVector3Tuple,
    normal: AutoMovieEngineSolidVector.cross(
      frame.v as AutoMovieVector3Tuple,
      frame.u as AutoMovieVector3Tuple,
    ),
  };
  const samePoint: number = 1e-6;
  const ordered: AutoMovieVector3Tuple[] =
    orientation(boundary, chart) * orientation(observedRoot, chart) > 0
      ? boundary
      : [...boundary].reverse();
  const edge: IAutoMovieCubicBezierCurve64 = linearRing(
    "shared conic edge",
    ordered.map((p: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      coordinates === undefined ? humanHandPalmWorld(p) : coordinates.into(0, p),
    ),
  );
  const rows: IAutoMovieContourLoft64.ISection[] = sections.map(
    (
      row: IAutoMovieHumanHandPalm.IFixedSection,
      i: number,
    ): IAutoMovieContourLoft64.ISection => {
      const curve: IAutoMovieCubicBezierCurve64 = row.loops[0]!.curve;

      /**
       * Express this source cubic in the numerical chart of its own plane.
       */
      function read(
        p: Readonly<AutoMovieVector3Tuple>,
      ): AutoMovieVector3Tuple {
        return coordinates!.into(i, humanHandPalmWorld(p));
      }
      const observed: IAutoMovieCubicBezierCurve64 =
        coordinates === undefined
          ? curve
          : {
              ...curve,
              spans: curve.spans.map(
                ([
                  a,
                  b,
                  c,
                  d,
                ]: AutoMovieCubicBezierControls3): AutoMovieCubicBezierControls3 => [
                  read(a),
                  read(b),
                  read(c),
                  read(d),
                ],
              ),
            };
      return {
        coordinateMm: coordinates?.stations[i] ?? row.coordinateMm,
        loops: [{ curve: i === 0 ? edge : observed, winding: 1 }],
      };
    },
  );
  const events: IAutoMovieContourLoft64.IEvent[] = [];
  if (terminal !== undefined) {
    const coordinate: number = terminal.maximum.coordinateMm;
    const before: number = rows[rows.length - 1]!.coordinateMm;
    const after: number | undefined = terminal.coordinatesMm.find(
      (s: number): boolean => s > coordinate,
    );
    if (before >= coordinate || after === undefined)
      throw new Error(
        "the observed maximum does not follow its last retained contour",
      );
    rows.push({ coordinateMm: after, loops: [] });
    events.push({
      name: "observed digit terminal",
      kind: "maximum",
      coordinateMm: coordinate,
      beforeMm: before,
      afterMm: after,
      before: [0],
      after: [],
      regular: terminal.singleTipQualified,
      terminal: terminal.maximum.pointsMm[0]!,
    });
  }
  const ordinary: IAutoMovieContourLoft64.IResult =
    AutoMovieEngineCurve.tessellateContourLoft64({
      sections: rows,
      events,
      chordToleranceMm: 0.1,
    });
  if (ordinary.unresolved.length !== 0 || ordinary.mesh.indices === null)
    throw new Error(
      `ordinary contour loft left unresolved strips: ${JSON.stringify(ordinary.unresolved)}`,
    );

  const positions: number[] = [];
  const remap: number[] = [];
  const start: number = clay.positions.length / 3;
  const p: number[] = ordinary.mesh.positions;
  for (let i: number = 0; i < p.length; i += 3) {
    const point: AutoMovieVector3Tuple = [
      p[i]! * 1000,
      p[i + 1]! * 1000,
      p[i + 2]! * 1000,
    ];
    const vertex: AutoMovieVector3Tuple =
      coordinates === undefined
        ? humanHandPalmWorld(point)
        : coordinates.out(point);
    const shared: number = boundary.findIndex(
      (b: AutoMovieVector3Tuple): boolean =>
        Math.hypot(...AutoMovieEngineSolidVector.sub(vertex, b)) <= samePoint,
    );
    if (shared >= 0) remap.push(base + shared);
    else {
      remap.push(start + positions.length / 3);
      positions.push(...vertex);
    }
  }
  const tiles: number[] =
    coordinates?.worldCollar === true
      ? worldCollar(ordinary, coordinates.stations, coordinates.out)
      : ordinary.mesh.indices;
  const indices: number[] = tiles.map((index: number): number => remap[index]!);
  const seam: Map<number, number> = new Map();
  for (let i: number = 0; i < indices.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = indices[i + k]! - base;
      const b: number = indices[i + ((k + 1) % 3)]! - base;
      if (a < 0 || a >= count || b < 0 || b >= count) continue;
      if ((a + 1) % count === b && !seam.has(a)) seam.set(a, 1);
      else if ((b + 1) % count === a && !seam.has(b)) seam.set(b, -1);
      else
        throw new Error(
          "the ordinary loft changed the existing terminal edge order",
        );
    }
  const seamDirections: Set<number> = new Set(seam.values());
  if (seam.size !== count || seamDirections.size !== 1)
    throw new Error(
      `the ordinary loft shared only ${seam.size}/${count} consistently oriented terminal edges`,
    );
  if (seamDirections.has(1))
    for (let i: number = 0; i < indices.length; i += 3)
      [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
  for (const value of positions) clay.positions.push(value);
  for (const index of indices) clay.indices.push(index);
  return `ordinary ${sections.length}-section span shares ${count} existing oriented edges. ${terminal === undefined ? "Distal end remains open" : "Closed at the unique observed terminal"}`;
}

/**
 * Signed orientation of a closed ring as seen from its section normal.
 */
function orientation(
  ring: readonly AutoMovieVector3Tuple[],
  plane: IHumanHandPalmPhysicalPlane,
): number {
  return ring.reduce(
    (sum: number, p: AutoMovieVector3Tuple, i: number): number =>
      sum +
      AutoMovieEngineSolidVector.dot(
        AutoMovieEngineSolidVector.cross(
          AutoMovieEngineSolidVector.sub(p, plane.origin),
          AutoMovieEngineSolidVector.sub(ring[(i + 1) % ring.length]!, plane.origin),
        ),
        plane.normal,
      ),
    0,
  );
}

/**
 * A polygonal edge represented by exact linear cubic spans.
 */
function linearRing(
  name: string,
  points: readonly AutoMovieVector3Tuple[],
): IAutoMovieCubicBezierCurve64 {
  const spans: AutoMovieCubicBezierControls3[] = points.map(
    (a: AutoMovieVector3Tuple, i: number): AutoMovieCubicBezierControls3 => {
      const b: AutoMovieVector3Tuple = points[(i + 1) % points.length]!;
      const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(b, a);
      return [
        a,
        AutoMovieEngineSolidVector.add(
          a,
          AutoMovieEngineSolidVector.scale(d, 1 / 3),
        ),
        AutoMovieEngineSolidVector.add(
          a,
          AutoMovieEngineSolidVector.scale(d, 2 / 3),
        ),
        b,
      ];
    },
  );
  return {
    type: "cubicBezier",
    name,
    closed: true,
    unit: "mm",
    phaseUnit: "mm",
    phaseIntervals: points.map((a: AutoMovieVector3Tuple, i: number): number =>
      Math.hypot(
        ...AutoMovieEngineSolidVector.sub(a, points[(i + 1) % points.length]!),
      ),
    ),
    spans,
  };
}

/**
 * Retile both observed palm collar spans in world millimetres without
 * changing any rim vertex.
 */
function worldCollar(
  loft: IAutoMovieContourLoft64.IResult,
  stations: readonly number[],
  world: (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple,
): number[] {
  const last: number = stations.length - 1;
  let indices: number[] | null = loft.mesh.indices;
  if (indices === null)
    throw new Error("The original palm collar must have indexed strips");
  for (const row of [last, last - 1])
    indices = worldCollarStrip(loft, stations, world, indices, row);
  return indices;
}

/**
 * Replace one collar strip while retaining its exact indexed rims and
 * winding.
 */
function worldCollarStrip(
  loft: IAutoMovieContourLoft64.IResult,
  stations: readonly number[],
  world: (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple,
  indices: number[],
  last: number,
): number[] {
  type Range = NonNullable<
    IAutoMovieContourLoft64.IResult["primitiveRanges"]
  >[number];
  const ranges: Range[] | undefined = loft.primitiveRanges?.filter(
    (row: Range): boolean =>
      row.kind === "strip" &&
      row.beforeMm === stations[last - 1] &&
      row.afterMm === stations[last],
  );
  if (ranges?.length !== 1)
    throw new Error("The original palm collar must own one ordinary strip");
  const range: Range = ranges[0]!;
  const positions: number[] = loft.mesh.positions;
  const begin: number = range.firstTriangle * 3,
    end: number = begin + range.triangleCount * 3;
  const old: number[] = indices.slice(begin, end);

  // Her terminal plane turns across the collar. Comparing separate flattened
  // charts there can match opposite sides of the hand and fold the strip.
  const available: Map<string, number> = new Map(
    [...new Set(old)].map((i: number): [string, number] => [
      positions.slice(i * 3, i * 3 + 3).join(","),
      i,
    ]),
  );
  const identity: Map<AutoMovieVector3Tuple, number> = new Map();
  const rings: AutoMovieVector3Tuple[][] = [last - 1, last].map(
    (row: number): AutoMovieVector3Tuple[] => {
      const rim:
        | IAutoMovieContourLoft64.IResult["construction"][number]
        | undefined = loft.construction.find(
        ({
          id,
        }: IAutoMovieContourLoft64.IResult["construction"][number]): boolean =>
          id.endsWith(`.section.${row}.loop.0`),
      );
      if (!rim)
        throw new Error("The physical palm collar lost an observed boundary");
      return rim.points.map(
        (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
          const index: number | undefined = available.get(p.join(","));
          if (index === undefined)
            throw new Error(
              "A measured collar knot has no indexed boundary vertex",
            );
          const q: AutoMovieVector3Tuple = world(AutoMovieEngineSolidVector.scale(p, 1000));
          identity.set(q, index);
          return q;
        },
      );
    },
  );
  const tiles: number[] = [];
  AutoMovieEngineCurve.tessellateContourStrip64(
    rings[0]!,
    rings[1]!,
    (
      a: AutoMovieVector3Tuple,
      b: AutoMovieVector3Tuple,
      c: AutoMovieVector3Tuple,
    ): void => {
      tiles.push(identity.get(a)!, identity.get(b)!, identity.get(c)!);
    },
    (point: AutoMovieVector3Tuple): string | undefined =>
      identity.get(point)?.toString(),
    ({
      qualified,
    }: Parameters<
      NonNullable<
        Parameters<typeof AutoMovieEngineCurve.tessellateContourStrip64>[4]
      >
    >[0]): void => {
      if (!qualified)
        throw new Error(
          "The world-space palm collar did not retain a qualified strip",
        );
    },
  );

  /**
   * Compare indexed rim winding independently from the physical curve order.
   */
  function boundary(faces: readonly number[]): Map<string, number> {
    const uses: Map<string, number> = new Map();
    for (let i: number = 0; i < faces.length; i += 3)
      for (let j: number = 0; j < 3; j++) {
        const a: number = faces[i + j]!,
          b: number = faces[i + ((j + 1) % 3)]!;
        const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
        uses.set(key, (uses.get(key) ?? 0) + (a < b ? 1 : -1));
      }
    return new Map(
      [...uses].filter(
        ([, winding]: [string, number]): boolean => winding !== 0,
      ),
    );
  }
  const prior: Map<string, number> = boundary(old),
    next: Map<string, number> = boundary(tiles);
  const direction: Set<number> = new Set(
    [...prior].map(
      ([edge, sign]: [string, number]): number =>
        sign * (next.get(edge) ?? 0),
    ),
  );
  if (prior.size !== next.size || direction.size !== 1 || direction.has(0))
    throw new Error(
      "The world-space palm collar changed the observed rim indices",
    );
  if (direction.has(-1))
    for (let i: number = 0; i < tiles.length; i += 3)
      [tiles[i + 1], tiles[i + 2]] = [tiles[i + 2]!, tiles[i + 1]!];
  return [...indices.slice(0, begin), ...tiles, ...indices.slice(end)];
}
