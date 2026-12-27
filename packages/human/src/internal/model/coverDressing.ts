import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { bindDressingFit } from "./bindDressingFit";
import { bounds } from "./bounds";
import { humanFinding } from "./humanFinding";

/**
 * Draw the clothes on the skin at rest, and find which triangles of the skin they cover.
 *
 * Without an admitted fit the layers are drawn where they were placed, and what is wrong stands beside them.
 */
export function coverDressing(
  { neutral, declared, placed, coverage, vertices }: coverDressing.IInput,
  solver?: IAutoMovieGarmentSolver,
): IAutoMovieResult<coverDressing.IOutput, IFinding, coverDressing.IOutput> {
  const errors: IFinding[] = [];
  const contributors: Map<number, Set<string>> = new Map();
  const faces: { triangle: number; depth: number }[] = [];
  const binding = bindDressingFit(neutral, declared, placed, coverage, vertices, (triangle, layer): void => {
    const names: Set<string> = contributors.get(triangle) ?? new Set<string>();
    names.add(layer);
    contributors.set(triangle, names);
  }, solver, (region, triangle, depth) => {
    faces[region] = { triangle, depth };
  });
  if (!binding.success) errors.push(...binding.errors);
  const buffers: Float32Array[] = binding.value.layers.map(({ positions }) => new Float32Array(positions.length));
  const drawn: ReadonlyMap<string, Float32Array> = new Map(binding.value.layers.map(({ name }, i) => [name, buffers[i]!]));
  const { obstacles } = neutral;
  const report: IAutoMovieGarmentStretchFit.IReport = binding.value.update(neutral.positions, buffers, false,
    obstacles?.length ? new Map(obstacles.map(({ id, mesh }) => [id, mesh.positions])) : undefined);
  if (!report.success) {
    const reasons = [...report.findings ?? []];
    for (const [i, region] of report.regions.entries()) {
      if (region.success) continue;
      reasons.push(describeRegion(region));
      const face = faces[i];
      if (!coverage || !face) continue;
      const { minimum, maximum } = coverage.standoff;
      const { by } = coverage.regions[i]!;
      const origins = placed.flatMap(({ id, origin: { x, y, z } }) =>
        drawn.has(id) && by.includes(id) ? [`${id} (${x}, ${y}, ${z}) m`] : []);
      reasons.push(
        `Skin triangle ${face.triangle}, standoff [${minimum}, ${maximum}] m, ` +
        `hollow depth ${face.depth} m, maximum for outward-facing cloth ${maximum + face.depth} m.`,
        `Layer origins: ${origins.join(", ")}.`,
      );
    }
    errors.push(humanFinding("human.dressed", "uncertain", ["coverage"], "fully covered skin regions",
      reasons.join(" ") || "The draw buffers do not preserve the admitted fit."));
  }
  const value: coverDressing.IOutput = {
    report,
    layers: !report.success ? placed : placed.map((layer): IAutoMovieModelProducts.ILayer => {
      const draw: Float32Array | undefined = drawn.get(layer.id);
      return draw ? {
        ...layer, surface: {
          ...layer.surface, bounds: bounds(draw),
          mesh: { ...layer.surface.mesh, positions: Array.from(draw), normals: null },
        },
      } : layer;
    }),
    coverage: Array.from(contributors, ([triangle, names]): IAutoMovieModelProducts.ICoverage =>
      ({ mesh: "body.0", triangle, layers: [...names] })),
  };
  return errors.length ? { success: false, value, errors } : { success: true, value };
}

/** Keep the original metre values for comparing the drawing with the placed layers. */
function describeRegion(
  { name, reason, required, uncovered, unresolved, bare }: IAutoMovieGarmentStretchFit.IRegion,
): string {
  if (reason !== null) return reason;
  const area = `${name}: uncovered ${uncovered}, unresolved ${unresolved} square metres. Required ${required} square metres.`;
  if (!bare) return area;
  const { at: { x, y, z }, gap } = bare;
  const cloth = gap === null ? "no nearby cloth along the normal" : `signed cloth gap ${gap} m`;
  return `${area} Largest uncovered face at (${x}, ${y}, ${z}) m, ${cloth}.`;
}

export namespace coverDressing {
  export interface IInput {
    readonly neutral: IAutoMovieModelProducts["wearer"];
    readonly declared: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>;
    readonly placed: IAutoMovieModelProducts["layers"];
    readonly coverage: IAutoMovieDressing["coverage"];
    readonly vertices: readonly number[] | undefined;
  }

  export type IOutput = Pick<IAutoMovieModelProducts["dressed"], "layers" | "report" | "coverage">;
}

type IFinding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
