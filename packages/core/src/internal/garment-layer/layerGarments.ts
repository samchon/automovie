import type {
  IAutoMovieArchetypeError,
  IAutoMovieColor,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentStretchFit,
  IAutoMovieGarmentStretchSet,
  IAutoMovieGarmentWearer,
  IAutoMovieResult,
} from "@automovie/interface";

import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";
import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { measureGarmentCoverage } from "../garment-coverage/measureGarmentCoverage";
import { adoptGarmentErrors } from "../garment-cut/adoptGarmentErrors";
import { createGarmentError } from "../garment-cut/createGarmentError";
import { cutGarment } from "../garment-cut/cutGarment";
import type { GarmentFollow } from "../garment-follow/GarmentFollow";
import { prepareGarmentFollow } from "../garment-follow/prepareGarmentFollow";
import { wearGarment } from "../garment-wear/wearGarment";
import { markGarmentRegions } from "./markGarmentRegions";

/** Fragments and splits per skin face. Skin beyond them is reported as unresolved. */
const WORK = { budget: 48, refinements: 10 } as const;

/** A garment at rest, with the binding that carries it. */
interface ILayer extends IAutoMovieGarmentStretchFit.ILayer {
  readonly thickness: number;
  readonly follow: GarmentFollow;
}

/** The skin one region needs covered and the layers that may cover it. */
interface IRegion {
  readonly name: string;
  readonly inside: Float64Array;
  readonly faces: readonly number[];
  readonly layers: readonly number[];
  /** Triangles of those layers, one buffer after another. */
  readonly indices: readonly number[];
}

/**
 * Put stretch garments on a neutral skin from the inside out and bind each to
 * the skin below it.
 *
 * arXiv 2610.15582, the layered drape of GarmentCode-XL: each garment settles
 * alone, then lies still as a thin shell under the next. Two cloths keep half
 * of both thicknesses between their middles.
 */
export function layerGarments(
  wearer: IAutoMovieGarmentWearer,
  set: IAutoMovieGarmentStretchSet,
): IAutoMovieResult<IAutoMovieGarmentStretchFit, IAutoMovieArchetypeError, null> {
  const names: string[] = set.layers.map(({ name }) => name);
  const name: string = names.join(", ");
  const errors: IAutoMovieArchetypeError[] = [];
  const reject = (axis: string, value: unknown, reason: string): void => {
    errors.push(createGarmentError({ name }, axis, value, reason));
  };
  const { regions, standoff } = set.coverage;
  if (!(standoff.minimum >= 0 && standoff.maximum >= standoff.minimum && standoff.maximum < Infinity))
    reject("coverage.standoff", standoff, "a standoff is a finite range from zero up");
  for (const [i, one] of names.entries())
    if (names.indexOf(one) !== i) reject(`layers[${i}].name`, one, "each layer has its own name");
  const cuts = set.layers.map(({ color, garment }, i): [IAutoMovieGarmentCut, IAutoMovieColor] | null => {
    const result = cutGarment(garment);
    if (!result.success) errors.push(...result.errors);
    try {
      const linear: IAutoMovieColor = srgbHexToLinearColor(color);
      return result.success ? [result.value, linear] : null;
    } catch (error) {
      reject(`layers[${i}].color`, color, (error as Error).message);
      return null;
    }
  });
  const marks: Float64Array[] | null = markGarmentRegions(wearer, regions, reject);
  const bind = prepareGarmentFollow(wearer);
  if (!bind.success) errors.push(...adoptGarmentErrors(name, bind.errors));
  if (errors.length || !marks || !bind.success) return { success: false, value: null, errors };

  const layers: ILayer[] = [];
  for (const [i, { name, support }] of set.layers.entries()) {
    const [cut, color] = cuts[i]!;
    const { thickness } = support.fabric;
    const under: IGarmentObstacle[] = layers.map((one) => ({
      positions: one.positions,
      indices: one.indices,
      clearance: (one.thickness + thickness) / 2,
    }));
    const worn = wearGarment(cut, { ...support, wearer }, under);
    if (!worn.success) return worn;
    const { positions } = worn.value;
    const bound = bind.value(positions);
    if (!bound.success)
      return { success: false, value: null, errors: adoptGarmentErrors(name, bound.errors) };
    const { indices, particles } = cut.topology!;
    layers.push({
      name, color, positions, thickness,
      indices: indices.map((corner) => particles[corner]!),
      follow: bound.value,
    });
  }
  const needs: IRegion[] = regions.map(({ name, by }, i): IRegion => {
    const inside: Float64Array = marks[i]!;
    const faces: number[] = [];
    for (let j: number = 0; j < wearer.indices.length; j += 3)
      if ([0, 1, 2].some((k) => inside[wearer.indices[j + k]!]! > 0)) faces.push(j / 3);
    const chosen: number[] = [...layers.keys()].filter((j) => by.includes(layers[j]!.name));
    let offset: number = 0;
    const indices: number[] = [];
    for (const j of chosen) {
      for (const row of layers[j]!.indices) indices.push(row + offset);
      offset += layers[j]!.positions.length / 3;
    }
    return { name, inside, faces, layers: chosen, indices };
  });
  return {
    success: true,
    value: {
      layers: layers.map(({ name, color, positions, indices }) => ({ name, color, positions, indices })),
      update: (skin, buffers) => {
        if (skin.length !== wearer.positions.length)
          throw new RangeError("Expected the posed skin in the vertex order of the neutral one.");
        if (buffers.length !== layers.length ||
            buffers.some((buffer, i) => buffer.length !== layers[i]!.positions.length))
          throw new RangeError("Expected one buffer as long as its positions for each layer.");
        for (const [i, { follow }] of layers.entries()) follow(skin, buffers[i]!);
        const report = needs.map((need) => measureRegion(wearer, standoff, skin, buffers, need));
        return { success: report.every(({ success }) => success), regions: report };
      },
    },
  };
}

/** Measure one region on the buffers that are drawn. */
function measureRegion(
  wearer: IAutoMovieGarmentWearer,
  standoff: IAutoMovieGarmentStretchSet.ICoverage["standoff"],
  skin: ArrayLike<number>,
  buffers: readonly Float32Array[],
  { name, inside, faces, layers, indices }: IRegion,
): IAutoMovieGarmentStretchFit.IRegion {
  const refuse = (reason: string): IAutoMovieGarmentStretchFit.IRegion =>
    ({ name, success: false, required: 0, uncovered: 0, unresolved: 0, reason });
  if (!layers.length) return refuse("No layer that may cover this region is worn.");
  const result = measureGarmentCoverage({
    wearer: { ...wearer, positions: skin },
    faces,
    inside,
    positions: layers.flatMap((i) => Array.from(buffers[i]!)),
    indices,
    ...standoff,
    ...WORK,
  });
  if (!result.success) return refuse(result.errors.map(({ reason }) => reason).join(" "));
  const { required, uncovered, unresolved } = result.value;
  return {
    name, success: uncovered === 0 && unresolved === 0, required, uncovered, unresolved, reason: null,
  };
}
