import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { IDetailForm } from "../../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../../detail-forms/JOINERY_DRESSES";
import { roundedBox } from "../../detail-forms/roundedBox";
import { EASED_ROD } from "./EASED_ROD";
import type { IPartSolid } from "./IPartSolid";

const SOFT_BOX: IDetailForm.Dress = roundedBox(0.18);
const MOULDED_BOX: IDetailForm.Dress = roundedBox(0.12);

const SOFT_MATERIALS: ReadonlySet<IPartSolid["material"]> = new Set([
  "foamRubber",
  "leather",
  "polyester",
  "polyurethaneFoam",
  "polystyreneFoam",
]);

const MOULDED_MATERIALS: ReadonlySet<IPartSolid["material"]> = new Set([
  "porcelain",
  "abs",
  "acetal",
  "polypropylene",
  "polyethylene",
  "polystyrene",
  "pvc",
  "nylon",
  "rubber",
  "hardRubber",
]);

/**
 * Default high-detail finish for a physical solid when neither the caller nor the family supplies
 * a specialized drawing.
 *
 * Invisible proxy panels (`opacity === 0`) and drawn-only wires keep their own form.
 */
export function defaultPartDrawing(
  solid: IPartSolid,
): IAutoMoviePartLeaf["drawing"] | undefined {
  if (solid.opacity === 0) return undefined;
  if (
    solid.weight !== undefined &&
    "type" in solid.weight &&
    solid.weight.type === "drawing"
  )
    return undefined;
  const { shape } = solid;
  if (shape.type === "box" || (shape.type === "strut" && shape.section)) {
    if (SOFT_MATERIALS.has(solid.material)) return SOFT_BOX;
    if (MOULDED_MATERIALS.has(solid.material)) return MOULDED_BOX;
    return JOINERY_DRESSES.board;
  }
  if (shape.type === "strut" && shape.wall?.from.inner === 0 && shape.wall.to.inner === 0)
    return EASED_ROD;
  if (shape.type === "tube") {
    // Keep flat-sided prisms (such as hex nuts) and hollow tubes untouched unless dressed explicitly.
    if (shape.segments !== undefined) return undefined;
    if (
      Array.isArray(shape.stations) &&
      shape.stations.every((station) => station.inner === undefined || station.inner === 0)
    )
      return EASED_ROD;
  }
  return undefined;
}
