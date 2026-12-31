import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieDressingSurface,
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentTopology,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import { AutoMoviePhysicsDressing } from "@automovie/physics";

/** How often to divide each face along the curve of the cloth. */
const DIVISIONS: number = 2;
/** Maximum deviation of a drawn edge from its round in metres. */
const ROUND: number = 5e-5;

interface IPiece {
  readonly id: string;
  readonly topology: IAutoMovieGarmentTopology;
  readonly thickness: number;
}

interface IFinished extends IAutoMovieGarmentStretchFit {
  readonly additional: readonly IAutoMovieGarmentCoverage.IRegion[];
  readonly shade: ReturnType<typeof AutoMovieGeometryGarment.prepareFinish>["shade"];
}

/**
 * Carry the solved fabric and inspect the actual rounded drawing in each pose.
 *
 * The fit checks the material, its strain and its contact before subdivision.
 * A required region must also be covered by the faces that the camera sees.
 */
export function prepareHumanOutfitFinish(
  wearer: IAutoMovieDressingSurface,
  coverage: IAutoMovieGarmentCoverage,
  pieces: readonly IPiece[],
  fit: IAutoMovieGarmentStretchFit,
): IFinished {
  if (!pieces.length || fit.layers.length !== pieces.length)
    throw new Error("Expected every fitted layer.");
  const rows: Float32Array[] = [];
  const particles: Float64Array[] = [];
  const sources: Uint32Array[] = [];
  for (const [i, { id, topology }] of pieces.entries()) {
    const layer: IAutoMovieGarmentStretchFit.ILayer = fit.layers[i]!;
    if (id !== layer.name || layer.positions.length !== 3 * topology.particles.length ||
      layer.indices.length !== topology.indices.length ||
      layer.indices.some((row: number, j: number): boolean => row !== topology.indices[j]))
      throw new Error(`Changed fitted surface for ${id}.`);
    rows.push(Float32Array.from(layer.positions));
    particles.push(new Float64Array(3 * topology.masses.length));
    const source: Uint32Array = new Uint32Array(topology.masses.length);
    for (const [row, point] of topology.particles.entries()) source[point] = 3 * row;
    sources.push(source);
  }
  const finish: ReturnType<typeof AutoMovieGeometryGarment.prepareFinish> =
    AutoMovieGeometryGarment.prepareFinish(pieces, { levels: DIVISIONS, tolerance: ROUND });

  function place(): Float64Array[] {
    for (const [i, source] of sources.entries()) {
      const solved: Float64Array = particles[i]!;
      const draw: Float32Array = rows[i]!;
      for (let point: number = 0; point < source.length; ++point) {
        const offset: number = source[point]!;
        solved[3 * point] = draw[offset]!;
        solved[3 * point + 1] = draw[offset + 1]!;
        solved[3 * point + 2] = draw[offset + 2]!;
      }
    }
    return finish.place(particles);
  }

  const rest: Float64Array[] = place();
  const neutral: Float32Array[] = rows.map((row: Float32Array): Float32Array => row.slice());
  const layers: IAutoMovieGarmentStretchFit.ILayer[] = fit.layers.map((
    { name, color }: IAutoMovieGarmentStretchFit.ILayer, i: number,
  ): IAutoMovieGarmentStretchFit.ILayer => ({
    name, color, positions: rest[i]!, indices: finish.surfaces[i]!.indices,
  }));
  const additional = pieces.some(({ id }) => id === "hoodie") ? SPORTS : [];
  const inspect: ReturnType<typeof AutoMoviePhysicsDressing.prepareDressingCoverage> = AutoMoviePhysicsDressing.prepareDressingCoverage(
    wearer, layers, { ...coverage, regions: [...coverage.regions, ...additional] },
    wearer.vertices && new Set(wearer.vertices),
  );
  return {
    layers, additional,
    shade: finish.shade,
    update(
      skin: ArrayLike<number>, buffers: readonly Float32Array[], contacts?: boolean,
      obstacles?: ReadonlyMap<string, ArrayLike<number>>,
      work?: IAutoMovieWorkObserver,
    ): IAutoMovieGarmentStretchFit.IReport {
      const report: IAutoMovieGarmentStretchFit.IReport = fit.update(skin, rows, contacts, obstacles, work);
      if (!report.success || report.findings?.length) return report;
      // Only the solved draw rows determine the finish. A separate obstacle
      // can still have invalidated the fit above without moving any row.
      let same: boolean = true;
      for (let i: number = 0; i < rows.length && same; ++i) {
        const current: Float32Array = rows[i]!;
        const original: Float32Array = neutral[i]!;
        for (let j: number = 0; j < current.length; ++j)
          if (!Object.is(current[j], original[j])) {
            same = false;
            break;
          }
      }
      const drawn: Float64Array[] = same ? rest : place();
      for (const [i, points] of drawn.entries()) buffers[i]!.set(points);
      const visible: IAutoMovieGarmentStretchFit.IReport = inspect(skin, buffers, undefined, undefined, work);
      return report.contacts ? { ...visible, contacts: report.contacts } : visible;
    },
  };
}

// Divide the neutral wearer at the hip plane. The torso and both legs
// share that boundary so no band of skin falls between separate checks.
// The leg planes pass through the corresponding ankle, even on unequal legs.
const HIPS: readonly string[] = ["leftUpperLeg", "rightUpperLeg"];
const NECK: readonly string[] = ["neck"];
const SPORTS: readonly IAutoMovieGarmentCoverage.IRegion[] = [
  {
    name: "torso", by: ["hoodie", "trousers"],
    parts: [{ bounds: [
      { type: "beyond", from: HIPS, to: NECK, share: 0 },
      { type: "before", from: HIPS, to: NECK, share: 1 },
    ] }],
  },
  ...["left", "right"].map((side): IAutoMovieGarmentCoverage.IRegion => ({
    name: `${side} leg`, by: ["trousers"],
    parts: [{ bounds: [
      { type: "before", from: HIPS, to: NECK, share: 0 },
      { type: "beyond", from: HIPS, to: [`${side}UpperLeg`], share: 0 },
      { type: "beyond", from: [`${side}Foot`], to: [`${side}UpperLeg`], share: 0 },
    ] }],
  })),
];
