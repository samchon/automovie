import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";

/**
 * What a stored-pressure extinguisher shows: a drawn shell with its foot ring and domed
 * shoulder, a valve block over its collar with the pressure gauge, pressed levers and a
 * hollow horn.
 */
export const FIRE_EXTINGUISHER_DRESS: readonly IDetailForm.Row[] = [
  [/^cylinder$/, turnedForm([
    [0, 0, 0.12], [0.8, 0, 0.08], [0.86, 0], [0.95, 0], [0.97, 0, 0.03], [0.97, 0, 0.12], [1, 0, 0.2],
    [1, 1, -0.62], [0.97, 1, -0.44], [0.89, 1, -0.28], [0.75, 1, -0.15], [0.56, 1, -0.06], [0.36, 1, -0.02],
    [0.34, 1],
  ])],
  [/^valve$/, piecedForm(
    { dress: edgedForm("y", "x", 0.12, [[0, 0.08], [0, 0, 0.08], [1, 0, -0.08], [1, 0.08]]), size: [1, 0.64, 1], at: [0, 0.18, 0] },
    { dress: turnedForm([[0.92, 0], [1, 0.1], [1, 0.7], [0.86, 0.86], [0.86, 1]]), size: [1.16, 0.38, 1.16], at: [0, -0.31, 0] },
    // The gauge looks out of the valve's side, its dial sunk behind a rim.
    {
      dress: turnedForm([[0.8, 0], [0.8, 0.4], [1, 0.45], [1, 0.95], [0.94, 1], [0.86, 1], [0.84, 0.8], [0, 0.8]]),
      size: [0.72, [0, 0.36], 0.72],
      at: [0.64, 0.12, 0],
      turn: { z: -90 },
    },
  )],
  // The pressed bars narrow at the valve and end broad and round where the hand holds them.
  [/^handle$/, carvedForm("z", [
    [0, 0.62, 0.62, 5], [0.02, 0.86, 0.9, 5], [0.06, 1, 1, 5], [0.55, 1, 1, 5], [0.72, 0.8, 1, 5], [1, 0.8, 1, 5],
  ])],
  [/^lever$/, carvedForm("z", [
    [0, 0.6, 0.6, 5], [0.02, 0.84, 0.9, 5], [0.07, 1, 1, 5], [0.5, 0.94, 1, 5], [0.7, 0.72, 1, 5], [1, 0.72, 1, 5],
  ])],
  [/^cheek(Left|Right)$/, slabForm(
    "x",
    [[-1, -1], [0.3, -1], [0.72, -0.86], [0.94, -0.5], [1, 0], [0.94, 0.5], [0.72, 0.86], [0.3, 1], [-1, 1]],
    [[0, 0.97], [0.2, 1], [0.8, 1], [1, 0.97]],
  )],
  [/^horn$/, turnedForm([
    [0.46, 0], [0.5, 0.02], [0.5, 0.26], [0.56, 0.36], [0.74, 0.6], [1, 0.98], [0.98, 1], [0.92, 1], [0.66, 0.6],
    [0.44, 0.34], [0.34, 0.3], [0, 0.3],
  ])],
];
