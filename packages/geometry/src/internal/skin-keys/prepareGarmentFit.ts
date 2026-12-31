import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieModel,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { nameGarmentPart } from "../garment-cut/nameGarmentPart";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import { linkBones } from "../rig-pose/linkBones";
import { prepareSkinMeshInto } from "../skinning/prepareSkinMeshInto";
import type { IModelSkins } from "./IModelSkins";
import { prepareGarmentWearer } from "./prepareGarmentWearer";

/** Measure the fit in one pose without constructing tracks, lighting or solid attachments. */
export function prepareGarmentFit(
  model: Pick<IAutoMovieModel, "parts" | "outputs">,
  skins: IModelSkins,
  fit: IAutoMovieGarmentStretchFit,
): IGarmentFitReader | undefined {
  const wearer = prepareGarmentWearer(model, skins, fit);
  if (!wearer) return undefined;
  const { rest } = wearer;
  let extent = 0;
  let retained: Float64Array | undefined;
  const cloths = fit.layers.map(({ name, positions }) => {
    const mesh = wearer.meshes.get(nameGarmentPart(name));
    if (!mesh) return { positions };
    const length = mesh.positions.length;
    extent = Math.max(extent, length);
    return { length, place: prepareSkinMeshInto(mesh, rest) };
  });
  const read: IGarmentFitReader = (posed, work) => {
    if (work) {
      const values = 7 * wearer.poser.rig.links.length;
      work.debit("operations", values);
      work.debit("traversed", values * Float64Array.BYTES_PER_ELEMENT);
    }
    const bones = linkBones(wearer.poser.rig, posed.frames);
    // The caller can account for retained storage when the read ends, even on failure.
    const release = !retained && extent ? work?.reserve(extent * Float64Array.BYTES_PER_ELEMENT) : undefined;
    try {
      retained ??= new Float64Array(extent);
      const placed = retained;
      const layers = cloths.map((cloth) => {
        if (cloth.positions) {
          work?.debit("traversed", cloth.positions.byteLength);
          return Float32Array.from(cloth.positions);
        }
        const { place, length } = cloth;
        work?.debit("operations", length);
        work?.debit("traversed", length * Float64Array.BYTES_PER_ELEMENT);
        place(bones, placed);
        work?.debit("traversed", length * Float64Array.BYTES_PER_ELEMENT);
        return Float32Array.from(placed.subarray(0, length));
      });
      const report = wearer.settle(posed, bones, layers, true, undefined, undefined, work);
      return { layers, report };
    } finally {
      release?.();
    }
  };
  return Object.defineProperty(read, "placementBytes", { get: () => retained?.byteLength ?? 0 });
}

interface IGarmentFitReader {
  (posed: IPosedRig, work?: IAutoMovieWorkObserver): IFittedLayers;
  /** Bytes retained for layer placement, zero before the first allocation. */
  readonly placementBytes?: number;
}

interface IFittedLayers {
  readonly layers: readonly Float32Array[];
  readonly report: IAutoMovieGarmentStretchFit.IReport;
}
