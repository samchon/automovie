import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD } from "./PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD";

/** Read a world point in the world-aligned frame. */
export const toPhysicalSupportSpanContactsLocal: (
  point: AutoMovieEnginePhysicalPlanarPolygon.ILocalPoint,
) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
  preparePlanarPolygonLocal(
    PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD,
  );
