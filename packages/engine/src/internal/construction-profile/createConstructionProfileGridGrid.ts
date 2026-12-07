import type {
  IAutoMovieConstructionProfileGrid,
  IAutoMovieConstructionProfileLoop,
  IAutoMoviePreparedConstructionProfile,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { CREATE_CONSTRUCTION_PROFILE_GRID_CELLS } from "./CREATE_CONSTRUCTION_PROFILE_GRID_CELLS";
import { CREATE_CONSTRUCTION_PROFILE_GRID_DEPTH } from "./CREATE_CONSTRUCTION_PROFILE_GRID_DEPTH";
import type { CreateConstructionProfileGridPoint } from "./CreateConstructionProfileGridPoint";
import { createConstructionProfileGridDeviation } from "./createConstructionProfileGridDeviation";
import { createConstructionProfileGridInterleave } from "./createConstructionProfileGridInterleave";
import { createConstructionProfileGridMiddle } from "./createConstructionProfileGridMiddle";
import { createConstructionProfileGridSame } from "./createConstructionProfileGridSame";

/** Grid one loop on its own, so its scratch dies before the next. */
export function createConstructionProfileGridGrid(
  prepared: IAutoMoviePreparedConstructionProfile.IPrepared,
  loop: IAutoMovieConstructionProfileLoop,
  tolerance: number,
): IAutoMovieConstructionProfileGrid.IGrid {
  const first: number = 1000 * loop.domain[0];
  const last: number = 1000 * loop.domain[1];
  const poles: number[] =
    loop.pole === "both"
      ? [first, last]
      : loop.pole === "bottom"
        ? [first]
        : loop.pole === "top"
          ? [last]
          : [];
  const mid: number = createConstructionProfileGridMiddle(first, last);
  let stations: number[] =
    poles.length === 2
      ? [
          first,
          createConstructionProfileGridMiddle(first, mid),
          mid,
          createConstructionProfileGridMiddle(mid, last),
          last,
        ]
      : poles.length === 1
        ? [first, mid, last]
        : [first, last];
  const phases: Map<string, number[]> = new Map();
  for (const piece of loop.pieces) {
    const start: number = piece.clock[piece.direction === 1 ? 0 : 1];
    const scale: number = piece.direction * (piece.clock[1] - piece.clock[0]);
    const marks: Set<number> = new Set(
      prepared.surfaces.get(piece.id)!.period === undefined
        ? [0, 1]
        : [0, 0.25, 0.5, 0.75, 1],
    );
    for (const guide of prepared.definition.guides)
      if (guide.piece === piece.id) marks.add((guide.clock - start) / scale);
    phases.set(
      piece.id,
      [...marks].sort((a: number, b: number): number => a - b),
    );
  }
  const cache: Map<number, Map<string, Map<number, CreateConstructionProfileGridPoint>>> = new Map();

  /** Read a piece's world point, caching copies of successful readings. */
  function at(piece: string, station: number, phase: number): CreateConstructionProfileGridPoint {
    let row: Map<string, Map<number, CreateConstructionProfileGridPoint>> | undefined = cache.get(
      station,
    );
    if (row === undefined) {
      row = new Map();
      cache.set(station, row);
    }
    let curve: Map<number, CreateConstructionProfileGridPoint> | undefined = row.get(
      piece,
    );
    if (curve === undefined) {
      curve = new Map();
      row.set(piece, curve);
    }
    const old: CreateConstructionProfileGridPoint | undefined = curve.get(
      phase,
    );
    if (old !== undefined) return old;
    const owner: IAutoMovieSolidSurface = prepared.surfaces.get(piece)!;
    const value: readonly number[] = owner.point!(station, phase);
    if (value.length !== 3)
      AutoMovieEngineLoftAdmissionError.refuse(
        "Original profile grid has no Point0.",
      );
    const point: CreateConstructionProfileGridPoint = [
      value[0]!,
      value[1]!,
      value[2]!,
    ];
    curve.set(phase, point);
    return point;
  }

  for (let level: number = 0; level <= CREATE_CONSTRUCTION_PROFILE_GRID_DEPTH; level++) {
    const sampleStations: number[] = createConstructionProfileGridInterleave(
      stations,
    );
    const samples: Map<string, number[]> = new Map(
      [...phases].map(
        ([key, values]: [string, number[]]): [string, number[]] => [
          key,
          createConstructionProfileGridInterleave(values),
        ],
      ),
    );
    if (
      (stations.length - 1) *
        [...phases.values()].reduce(
          (sum: number, values: number[]): number => sum + values.length - 1,
          0,
        ) >
      CREATE_CONSTRUCTION_PROFILE_GRID_CELLS
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        "Original profile grid exceeds its declared cell-work limit.",
      );
    for (const station of sampleStations)
      for (const piece of loop.pieces)
        for (const phase of samples.get(piece.id)!)
          at(piece.id, station, phase);

    // These checks observe every sampled source row, without turning finite observations into a topology proof.
    for (const station of sampleStations) {
      for (let i: number = 0; i < loop.pieces.length; i++)
        createConstructionProfileGridSame(
          at(loop.pieces[i]!.id, station, 1),
          at(loop.pieces[(i + 1) % loop.pieces.length]!.id, station, 0),
          "Original loop has a mismatched boundary in its actual grid.",
        );
      if (poles.includes(station)) {
        const point: CreateConstructionProfileGridPoint = at(
          loop.pieces[0]!.id,
          station,
          0,
        );
        for (const piece of loop.pieces)
          for (const phase of samples.get(piece.id)!)
            createConstructionProfileGridSame(
              point,
              at(piece.id, station, phase),
              "Declared profile pole is not an actual point collapse at a queried original clock.",
            );
      }
    }
    const nextStations: Set<number> = new Set(stations);
    const nextPhases: Map<string, Set<number>> = new Map(
      [...phases].map(
        ([key, values]: [string, number[]]): [string, Set<number>] => [
          key,
          new Set(values),
        ],
      ),
    );
    let changed: boolean = false;
    for (const piece of loop.pieces) {
      const values: number[] = phases.get(piece.id)!;
      for (let i: number = 1; i < stations.length; i++)
        for (let j: number = 1; j < values.length; j++) {
          const a: number = stations[i - 1]!;
          const b: number = stations[i]!;
          const c: number = values[j - 1]!;
          const d: number = values[j]!;
          const u: number = createConstructionProfileGridMiddle(a, b);
          const v: number = createConstructionProfileGridMiddle(c, d);
          const centre: CreateConstructionProfileGridPoint = at(piece.id, u, v);
          const stationError: number = Math.max(
            ...[c, v, d].map((phase: number): number =>
              createConstructionProfileGridDeviation(
                at(piece.id, u, phase),
                at(piece.id, a, phase),
                at(piece.id, b, phase),
              ),
            ),
          );
          const phaseError: number = Math.max(
            ...[a, u, b].map((station: number): number =>
              createConstructionProfileGridDeviation(
                at(piece.id, station, v),
                at(piece.id, station, c),
                at(piece.id, station, d),
              ),
            ),
          );
          const diagonal: number = Math.max(
            createConstructionProfileGridDeviation(
              centre,
              at(piece.id, a, c),
              at(piece.id, b, d),
            ),
            createConstructionProfileGridDeviation(
              centre,
              at(piece.id, a, d),
              at(piece.id, b, c),
            ),
          );
          const cross: boolean =
            diagonal > tolerance &&
            stationError <= tolerance &&
            phaseError <= tolerance;
          if (stationError > tolerance || cross) {
            nextStations.add(u);
            changed = true;
          }
          if (phaseError > tolerance || cross) {
            nextPhases.get(piece.id)!.add(v);
            changed = true;
          }
        }
    }
    if (!changed)
      return {
        loop,
        stations: stations.filter(
          (station: number): boolean => !poles.includes(station),
        ),
        phases,
      };
    stations = [...nextStations].sort((a: number, b: number): number => a - b);
    for (const [key, values] of nextPhases)
      phases.set(
        key,
        [...values].sort((a: number, b: number): number => a - b),
      );
  }
  return AutoMovieEngineLoftAdmissionError.refuse(
    "Original profile tessellation cannot meet its sampled chord criterion within the declared refinement limit.",
  );
}
