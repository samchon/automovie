import { AutoMovieGeometrySubdivisionLimitOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieSubdivisionCage,
  IAutoMovieSubdivisionStencilTable,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { fitHumanStationSketch } from "./fitHumanStationSketch";
import { prepareHumanStationCut } from "./prepareHumanStationCut";

/**
 * Calibrate an open quad tube from a single anatomical path. Every survey
 * identifies the same ordered anatomical phases by their incident source
 * triangles. A phase starts at its face's incoming section vertex. No phase
 * is inferred by nearest distance between adjacent sections.
 *
 * Aligned strips follow Blender 93044e114a5b bmo_bridge.cc:395–444.
 * Compile the limit table once per topology as in OpenSubdiv 86b1a462e50e
 * far/stencilTableFactory.cpp:63–118 and regression/osd_regression/main.cpp:215–258.
 */
export function calibrateHumanStationTube(
  mesh: Parameters<typeof prepareHumanStationCut>[0],
  line: IAutoMovieHumanSharedSkeleton.ILine,
  surveys: ReadonlyMap<string, { region: ReadonlySet<number>; phases: readonly number[] }>,
  levels: 1 | 2,
): {
  cage: IAutoMovieSubdivisionCage;
  sketches: ReadonlyMap<string, ReturnType<typeof fitHumanStationSketch>>;
  table: IAutoMovieSubdivisionStencilTable;
  evaluate: (positions: readonly number[]) => Float64Array;
} {
  const cut: ReturnType<typeof prepareHumanStationCut> = prepareHumanStationCut(mesh);
  const sketches: Map<string, ReturnType<typeof fitHumanStationSketch>> = new Map();
  const positions: number[] = [];
  const faces: number[][] = [];
  const loops: Map<string, number[]> = new Map();
  let previous: number[] | undefined;
  for (const station of line.stations) {
    const survey = surveys.get(station.id);
    if (!survey) continue;
    const count: number = survey.phases.length;
    if (loops.has(station.id) || count < 3 || (previous && previous.length !== count))
      throw new RangeError(`${station.id}: incompatible anatomical port.`);
    const section: ReturnType<typeof cut> = cut(station, survey.phases[0]!, survey.region);
    const addresses: Map<number, number> = new Map();
    for (const [index, face] of section.faces.entries()) addresses.set(face, index);
    const samples: number[] = survey.phases.map((face: number): number => addresses.get(face) ?? -1);
    if (samples.some((i: number, k: number): boolean => i < 0 || (k > 0 && i <= samples[k - 1]!)))
      throw new RangeError(`${station.id}: missing or reversed phase correspondence.`);
    const ring: number[] = [];
    const second: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(station.tangent, station.transverse);
    const spans: ReturnType<typeof fitHumanStationSketch> = fitHumanStationSketch(section, (first, parameters, control): void => {
      while (ring.length < count && samples[ring.length]! < first + parameters.length - 1) {
        const t: number = parameters[samples[ring.length]! - first]!;
        const s: number = 1 - t;
        const ss: number = s * s;
        const tt: number = t * t;
        const a: number = ss * s;
        const b: number = 3 * ss * t;
        const c: number = 3 * s * tt;
        const d: number = tt * t;
        function read(axis: keyof IAutoMovieVector2): number {
          return a * control[0]![axis] + b * control[1]![axis] +
            c * control[2]![axis] + d * control[3]![axis];
        }
        const p: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
          AutoMovieGeometryVector3.addScaled(station.position, station.transverse, read("x")), second, read("y"),
        );
        ring.push(positions.length / 3);
        positions.push(p.x, p.y, p.z);
      }
    });
    sketches.set(station.id, spans);
    loops.set(station.id, ring);
    if (previous)
      for (let i: number = 0; i < count; ++i) {
        const j: number = (i + 1) % count;
        faces.push([previous[i]!, previous[j]!, ring[j]!, ring[i]!]);
      }
    previous = ring;
  }
  if (loops.size < 2 || surveys.size !== loops.size) throw new RangeError("Incomplete station survey.");
  const cage: IAutoMovieSubdivisionCage = { positions, faces };
  const table: IAutoMovieSubdivisionStencilTable = AutoMovieGeometrySubdivisionLimitOperations.refineSubdivisionCage({
    cage, levels, semanticCageLoops: Object.fromEntries(loops),
  });
  function evaluate(input: readonly number[]): Float64Array {
    if (input.length !== table.cageVertexCount * 3 || !input.every(Number.isFinite))
      throw new RangeError("Incompatible cage positions.");
    const output: Float64Array = new Float64Array(3 * table.refinedVertexCount);
    for (let i: number = 0; i < table.refinedVertexCount; ++i)
      for (let j: number = table.offsets[i]!; j < table.offsets[i + 1]!; ++j)
        for (let k: number = 0; k < 3; ++k)
          output[3 * i + k]! += table.weights[j]! * input[3 * table.indices[j]! + k]!;
    return output;
  }
  return { cage, sketches, table, evaluate };
}
