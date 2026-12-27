import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import { ringForm } from "../detail-forms/ringForm";
import { SPRUNG_CLAMP_DRAWINGS } from "../prop-detail/SPRUNG_CLAMP_DRAWINGS";

/** The flat housing of a ring light, its diffuser sunk behind two lips on the side toward `+Y`. */
const RING_LIGHT = ringForm(
  [
    [0.18, 0],
    [0.82, 0],
    [0.95, 0.06],
    [1, 0.2],
    [1, 0.8],
    [0.95, 0.94],
    [0.86, 1],
    [0.8, 1],
    [0.78, 0.9],
    [0.22, 0.9],
    [0.2, 1],
    [0.14, 1],
    [0.05, 0.94],
    [0, 0.8],
    [0, 0.2],
    [0.05, 0.06],
  ],
  "square",
);

/** The parts of a camera stand that are more than one straight cell: its clamp and its ring light. */
export function drawCameraStand(
  { kind }: AutoMovieArchetypeCameraStand.IParams,
): AutoMovieArchetypeDetail.ISelection<AutoMovieArchetypeCameraStand.Dimension>["drawings"] {
  return [
    ...SPRUNG_CLAMP_DRAWINGS,
    ...(kind === "ringLightStand" ? [{ part: "ring", form: RING_LIGHT }] : []),
  ];
}
