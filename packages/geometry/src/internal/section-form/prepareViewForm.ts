import type {
  IAutoMovieConstructionView,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import { missGeometry } from "../geometry-result/missGeometry";
import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import { create as createViewLoft } from "../loft/engineViewLoft/create";
import { partConstructionViews } from "../solid-construction/partConstructionViews";
import { add, dot, scale, subtract } from "../vectors/vector3";
import type { ISectionForm } from "./ISectionForm";
import { readSectionFrame } from "./readSectionFrame";

/** Read a part drawn from its front and side as one wall, or tell which statement gives no form. */
export function prepareViewForm(
  view: IAutoMovieConstructionView,
): IAutoMovieResult<ISectionForm, IAutoMovieGeometryError, null> {
  const part = partConstructionViews(view);
  if (!part.success) return part;
  const { chain, surface, diagnostics } = createViewLoft(part.value);
  if (!chain || !surface || diagnostics.length > 0)
    return {
      success: false,
      value: null,
      errors: diagnostics.length === 0
        ? [missGeometry("surface", "The outlines of the view give no surface.")]
        : diagnostics.flatMap(({ contract, detail, findings }) =>
            findings?.length ? findings : [missGeometry("surface", `${contract}: ${detail}`)]),
    };
  // Millimetres of the part to the point in which it closes there.
  const tips: Map<number, IAutoMovieVector3> = new Map([chain.pole, chain.opposite].flatMap(
    (pole: IAutoMovieLoftChain["pole"]) => pole
      ? [[pole.end === "bottom" ? view.stations[0]! : view.stations.at(-1)!, place(pole.point)] as const] : []));
  const frame = (at: number) => readSectionFrame(part.value.axis, at);
  const [first, last]: readonly [number, number] = surface.domain ?? [part.value.stations[0]!, part.value.stations.at(-1)!];
  // The surface may end at the ring nearest to a tip, and a cone leads on from there.
  const rings: number[] = [first, last].filter((end) =>
    part.value.stations.every((station) => Math.abs(station - end) > RING));
  const read = (station: number, phase: number): IAutoMovieVector3 => {
    const point = surface.point!(station, phase);
    if (!point.success) throw new RangeError(readGeometryFailureReason(point));
    return place(point.value);
  };
  return { success: true, value: {
    round: view.axis.type === "curved" || view.axis.type === "jointed",
    frame,
    walls: [{
      marks: [...view.stations, ...rings.map((ring) => ring / 1000)].sort((a, b) => a - b),
      hole: false,
      turn: 1,
      outline: (at) => {
        const { origin, x, y } = frame(at);
        const ring: number = Math.min(last, Math.max(first, 1000 * at));
        const end: number = view.stations[1000 * at < first ? 0 : view.stations.length - 1]!;
        const tip: IAutoMovieVector3 | undefined = tips.get(at) ?? (1000 * at === ring ? undefined : tips.get(end));
        const share: number = tips.has(at) ? 0 : tip ? (1000 * at - 1000 * end) / (ring - 1000 * end) : 1;
        return Array.from({ length: view.samples }, (_, k): IAutoMovieVector2 => {
          const wall: IAutoMovieVector3 | null = share === 0 ? null : read(ring, (2 * Math.PI * k) / view.samples);
          const point: IAutoMovieVector3 = !wall ? tip! : tip ? add(tip, scale(subtract(wall, tip), share)) : wall;
          const way: IAutoMovieVector3 = subtract(point, origin);
          return { x: dot(way, x), y: dot(way, y) };
        });
      },
    }],
  } };
}

/** Millimetres within which two stations are one ring. */
const RING: number = 1e-6;

function place([x, y, z]: readonly [number, number, number]): IAutoMovieVector3 {
  return { x: x / 1000, y: y / 1000, z: z / 1000 };
}
