import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieSoftBounds,
} from "@automovie/interface";

import { garmentStretchAdmitted } from "./garmentStretchAdmitted";
import { garmentSurfaceBinding } from "./garmentSurfaceBinding";
import { humanFinding } from "./humanFinding";
import { measureDressingCoverage } from "./measureDressingCoverage";
import { bounds } from "./bounds";
import { separated } from "./separated";

/**
 * Bind each supported patch once. Measure extension, separation and coverage
 * after rounding to the requested draw buffers, including for a translation.
 */
export function bindDressingFit(
  wearer: IAutoMovieModelProducts["wearer"],
  declarations: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
  placed: IAutoMovieModelProducts["layers"],
  coverage: IAutoMovieDressing["coverage"],
  vertices?: readonly number[],
  covered?: (triangle: number, layer: string) => void,
): IAutoMovieResult<IAutoMovieGarmentStretchFit, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const layers: IAutoMovieGarmentStretchFit.ILayer[] = [];
  for (const [index, layer] of placed.entries()) {
    const color: string | undefined = declarations[index]!.color;
    const { positions, indices } = layer.surface.mesh;
    if (!color || !indices) {
      errors.push(humanFinding("human.fit", "reference", ["layers", index, color ? "garment" : "color"],
        "an indexed garment with an opaque colour", "The draw layer is incomplete."));
      continue;
    }
    layers.push({
      name: layer.id, color: AutoMovieGeometryMath.srgbHexToLinearColor(color),
      positions: Float64Array.from(positions), indices: [...indices],
    });
  }
  for (const [index, region] of coverage?.regions.entries() ?? []) {
    const present: boolean = placed.some((layer: IAutoMovieModelProducts.ILayer): boolean => region.by.includes(layer.id));
    if (!present) errors.push(humanFinding("human.fit", "reference", ["coverage", "regions", index],
      "a garment assigned to this region", `${region.name}: No layer covers the requested region.`, region.name));
  }
  if (errors.length) return { success: false, value: null, errors };
  const rest: Float64Array = Float64Array.from(wearer.positions);
  const neutral: IAutoMovieModelProducts["wearer"] = {
    positions: rest, indices: Uint32Array.from(wearer.indices), joints: structuredClone(wearer.joints),
  };
  const selected: Set<number> | undefined = vertices && new Set(vertices);
  const requirements: IAutoMovieDressing["coverage"] = structuredClone(coverage);
  const topology: IAutoMovieGarmentStretchFit.ILayer[] = structuredClone(layers);
  const charts: Float64Array[] = layers.map((layer: IAutoMovieGarmentStretchFit.ILayer): Float64Array => layer.positions.slice());
  const bindings: ReturnType<typeof garmentSurfaceBinding>[] = charts.map(
    (chart: Float64Array): ReturnType<typeof garmentSurfaceBinding> => garmentSurfaceBinding(neutral, chart),
  );
  const limits = declarations.map((layer: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>, i: number) => ({
    clearance: layer.clearance, thickness: layer.fabric.thickness, stretch: layer.stretch,
    flat: structuredClone(placed[i]!.cut.topology!),
  }));
  function update(skin: ArrayLike<number>, buffers: readonly Float32Array[]): IAutoMovieGarmentStretchFit.IReport {
    const failure: IAutoMovieGarmentStretchFit.IReport = { success: false, regions: [] };
    if (skin.length !== rest.length || buffers.length !== charts.length) return failure;
    const delta: number[] = [skin[0]! - rest[0]!, skin[1]! - rest[1]!, skin[2]! - rest[2]!];
    if (!delta.every(Number.isFinite)) return failure;
    let translation: boolean = true;
    for (let i: number = 0; i < skin.length; ++i) {
      if (!Number.isFinite(skin[i])) return failure;
      if (skin[i]! - rest[i]! !== delta[i % 3]! || skin[i]! - delta[i % 3]! !== rest[i]!) translation = false;
    }
    const used: Set<ArrayBufferLike> = new Set();
    if (ArrayBuffer.isView(skin)) used.add(skin.buffer);
    for (const [index, buffer] of buffers.entries()) {
      if (used.has(buffer.buffer) || buffer.length !== charts[index]!.length) return failure;
      used.add(buffer.buffer);
    }
    const body: IAutoMovieSoftBounds = bounds(skin);
    const boxes: IAutoMovieSoftBounds[] = [];
    for (const [index, chart] of charts.entries()) {
      const buffer: Float32Array = buffers[index]!;
      if (translation) {
        for (let i: number = 0; i < chart.length; ++i) buffer[i] = chart[i]! + delta[i % 3]!;
      } else if (!bindings[index]?.(skin, buffer)) return failure;
      const limit = limits[index]!;
      if (!garmentStretchAdmitted(limit.flat, buffer, limit.stretch)) return failure;
      const box: IAutoMovieSoftBounds = bounds(buffer);
      if (!separated(box, body, limit.clearance) || boxes.some(
        (other: IAutoMovieSoftBounds, i: number): boolean =>
          !separated(box, other, (limits[i]!.thickness + limit.thickness) / 2),
      )) return failure;
      boxes.push(box);
    }
    return requirements ? measureDressingCoverage(neutral, skin, topology, buffers, requirements, selected, covered)
      : { success: true, regions: [] };
  }
  return { success: true, value: { layers, update } };
}
