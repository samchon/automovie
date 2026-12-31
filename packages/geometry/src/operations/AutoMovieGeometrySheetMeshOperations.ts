/**
 * Sheet polytope extraction, planar triangulation, 3D manifold sheet stitching, holding/carrying
 * queries, and flat garment piece layout.
 *
 * @module
 */
export type { IHeldSheetSurface } from "../internal/sheet-mesh/IHeldSheetSurface";
export type { ILaidPieces } from "../internal/sheet-mesh/ILaidPieces";
export type { ILaidSheetPiece } from "../internal/sheet-mesh/ILaidSheetPiece";
export type { ILaidSheetSurface } from "../internal/sheet-mesh/ILaidSheetSurface";
export type { ISheetForm } from "../internal/sheet-mesh/ISheetForm";
export type { ISheetLevels } from "../internal/sheet-mesh/ISheetLevels";
export type { ISheetMesh } from "../internal/sheet-mesh/ISheetMesh";
export type { IThinnestFace } from "../internal/sheet-mesh/IThinnestFace";
export { carryingPoints } from "../internal/sheet-mesh/carryingPoints";
export { flatOf } from "../internal/sheet-mesh/flatOf";
export { heldPoints } from "../internal/sheet-mesh/heldPoints";
export { joinSheets } from "../internal/sheet-mesh/joinSheets";
export { layFlatSheet } from "../internal/sheet-mesh/layFlatSheet";
export { layHeldSheet } from "../internal/sheet-mesh/layHeldSheet";
export { layPieces } from "../internal/sheet-mesh/layPieces";
export { laySheetSurface } from "../internal/sheet-mesh/laySheetSurface";
export { measureSheetArea } from "../internal/sheet-mesh/measureSheetArea";
export { metPoints } from "../internal/sheet-mesh/metPoints";
export { prepareCarryingPoints } from "../internal/sheet-mesh/prepareCarryingPoints";
export { sheetForm } from "../internal/sheet-mesh/sheetForm";
export { sheetMesh } from "../internal/sheet-mesh/sheetMesh";
export { thinnestFace } from "../internal/sheet-mesh/thinnestFace";
export { sheetSpan } from "../internal/sheet-mesh/sheetSpan";
