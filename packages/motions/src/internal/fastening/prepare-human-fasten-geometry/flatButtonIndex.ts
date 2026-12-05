import { AutoMovieEngineQuaternion, AutoMovieEngineVector3, AutoMovieEnginePhysics, AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanPropReader, IAutoMovieMotionFrameTargetSite, IAutoMovieAffordance, IAutoMoviePhysicalShapeBox, IAutoMovieVector3 } from "@automovie/interface";

import { fastenAffordance } from "./fastenAffordance";
import { fastenSite as prepareHumanFastenGeometryFastenSite } from "./fastenSite";
import { UP as PREPARE_HUMAN_FASTEN_GEOMETRY_UP } from "./UP";
import { outward as prepareHumanFastenGeometryOutward } from "./outward";
import { OPPOSITION as PREPARE_HUMAN_FASTEN_GEOMETRY_OPPOSITION } from "./OPPOSITION";
import { IDENTITY as IPrepareHumanFastenGeometryDENTITY } from "./IDENTITY";

/** Bind the two named face centres to the same rigid slider-owned box. */
export function flatButtonIndex(
  reader: IAutoMovieMotionHumanPropReader,
  target: IAutoMovieMotionFrameTargetSite,
  slider: IAutoMovieAffordance,
  box: IAutoMoviePhysicalShapeBox,
  thumb: IAutoMovieAffordance,
): IAutoMovieAffordance {
  const axis: string = "fastener.button";
  if (target.entity !== reader.prop.subject || target.site === thumb.id)
    fastenAffordance(axis, target, "the flat button needs distinct faces on the same prop", "name its opposite index face");
  const index: IAutoMovieAffordance = prepareHumanFastenGeometryFastenSite(reader, target.site, axis);
  if (thumb.kind !== "surface" || index.kind !== "surface" || index.follows !== undefined ||
      index.rides !== slider.id || thumb.materialPart !== box.id || index.materialPart !== box.id)
    fastenAffordance(axis, target, "both faces must name the same box and ride its slider", "bind both surfaces to the slider's box part");
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    box.transform.rotation,
    PREPARE_HUMAN_FASTEN_GEOMETRY_UP,
  );
  const plus: boolean = AutoMovieEngineVector3.dot(prepareHumanFastenGeometryOutward(thumb), normal) >= 0;
  const anchor = AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(
    box,
  );
  for (const [face, sign] of [
    [thumb, plus ? 1 : -1],
    [index, plus ? -1 : 1],
  ] as const) {
    const out: IAutoMovieVector3 = AutoMovieEngineVector3.scale(normal, sign);
    if (AutoMovieEngineVector3.dot(prepareHumanFastenGeometryOutward(face), out) < PREPARE_HUMAN_FASTEN_GEOMETRY_OPPOSITION ||
        AutoMovieEngineVector3.distance(face.frame.translation, anchor(IPrepareHumanFastenGeometryDENTITY, out).point) >
          AutoMovieEngineFilmTolerance.REFINEMENT)
      fastenAffordance(axis, face.id, "the sites must point out from the centres of the two broad faces", "place them on the box's opposite local Y faces");
  }
  return index;
}
