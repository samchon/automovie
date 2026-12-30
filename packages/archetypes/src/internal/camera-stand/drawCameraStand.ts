import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import { sprungClampDrawings } from "../prop-detail/sprungClampDrawings";
import { CAMERA_STAND_BUILD } from "./CAMERA_STAND_BUILD";
import { RING_LIGHT } from "./RING_LIGHT";

/** The parts of a camera stand that are more than one straight cell: its clamp and its ring light. */
export function drawCameraStand(
  { kind, build }: AutoMovieArchetypeCameraStand.IParams,
): AutoMovieArchetypeDetail.ISelection<AutoMovieArchetypeCameraStand.Dimension>["drawings"] {
  return [
    ...sprungClampDrawings<AutoMovieArchetypeCameraStand.Dimension>(
      (build?.clamp ?? CAMERA_STAND_BUILD.clamp).bevel,
    ),
    ...(kind === "ringLightStand" ? [{ part: "ring", form: RING_LIGHT }] : []),
  ];
}
