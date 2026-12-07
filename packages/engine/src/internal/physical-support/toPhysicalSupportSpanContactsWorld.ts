import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD } from "./PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD";

/** Read a world-aligned frame point back in the world. */
export const toPhysicalSupportSpanContactsWorld: (
  point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
) => AutoMovieEnginePhysicalPlanarPolygon.IWorldResult =
  preparePlanarPolygonWorld(
    PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD,
  );
