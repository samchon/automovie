import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ringForm } from "../detail-forms/ringForm";
import { drawSprungClamp } from "../prop-detail/drawSprungClamp";
import { CAMERA_STAND_BUILD } from "./CAMERA_STAND_BUILD";

type Dimension = AutoMovieArchetypeCameraStand.Dimension;

/** The flat housing of a ring light, its diffuser sunk behind two lips on the side toward `+Y`. */
const RING_LIGHT = ringForm([
  [0.18, 0], [0.82, 0], [0.95, 0.06], [1, 0.2], [1, 0.8], [0.95, 0.94], [0.86, 1], [0.8, 1], [0.78, 0.9],
  [0.22, 0.9], [0.2, 1], [0.14, 1], [0.05, 0.94], [0, 0.8], [0, 0.2], [0.05, 0.06],
]);

/** The parts of a camera stand that are more than one straight cell: its clamp and its ring light. */
export function drawCameraStand(
  { kind, build }: AutoMovieArchetypeCameraStand.IParams,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const width = quantity<Dimension>("plateWidth");
  const ring = quantity<Dimension>("ringDiameter");
  const thick = quantity<Dimension>("ringThickness");
  const across = sum<Dimension>(ring, thick);
  return [
    ...drawSprungClamp<Dimension>({
      width,
      depth: quantity("plateDepth"),
      thickness: quantity("plateThickness"),
      opening: quantity("clampHeight"),
      travel: quantity("clampTravel"),
      backWidth: scaled({ ...CAMERA_STAND_BUILD, ...build }.clamp.back, width),
    }),
    ...(kind === "ringLightStand"
      ? [{
          part: "ring",
          form: RING_LIGHT<Dimension>({
            size: { x: across, y: thick, z: across },
            bore: scaled(0.5, difference(ring, thick)),
          }),
        }]
      : []),
  ];
}
