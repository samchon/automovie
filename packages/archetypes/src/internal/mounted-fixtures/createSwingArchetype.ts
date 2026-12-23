import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { SWING_UNITS } from "./SWING_UNITS";

/** Declare a playground swing's fixed frame. */
export function createSwingArchetype(
  params: AutoMovieArchetypeSwing.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSwing.Affordance,
  AutoMovieArchetypeSwing.Dimension
> {
  const { pivot, seatWidth, mass, grip, clearance, seatDepth } = params;
  const span = seatWidth + 2 * params.sideAllowance;
  const left = span / 2;
  const right = -left;
  const color = "#2d6a4f";
  return {
    type: "model",
    id: params.id ?? "swing",
    location: params.location,
    name: "swing",
    draw: {
      family: "swing",
      units: SWING_UNITS,
      fixed: { pivot, seatWidth, mass, grip, clearance, seatDepth },
      limits: {
        clearance: { unit: "m", minimum: params.thickness, maximum: "pivot", open: "both", required: true, source: "Seat clear of the ground and below the suspension" },
        seatDepth: { unit: "m", minimum: 0, maximum: null, open: "minimum", required: true, source: "Seat depth" },
        seatWidth: { unit: "m", minimum: 0, maximum: null, open: "minimum", required: true, source: "Seat width" },
      },
      // @todo These rows are fits of this one model. They go when the compiler
      // can hold a grip's whole length on its bar and one model's parts clear of
      // another's; those relations then take their place.
      constraints: [
        { terms: { pivot: 1, clearance: -1, grip: -1 }, minimum: params.gripLength / 2, reason: "The full grip must lie below the pivot." },
        { terms: { grip: 1 }, minimum: params.gripLength / 2, reason: "The grip must clear the seat." },
        { terms: { seatWidth: 1 }, maximum: span - params.postDiameter, reason: "The seat must fit between the posts." },
      ],
    },
    parts: [
      {
        id: "rightPost",
        color,
        shape: {
          type: "strut",
          radius: params.postDiameter / 2,
          from: { part: null, offset: { x: right } },
          to: { part: null, offset: { x: right, y: pivot - params.beamDiameter / 2 } },
        },
      },
      {
        id: "leftPost",
        color,
        shape: {
          type: "strut",
          radius: params.postDiameter / 2,
          from: { part: null, offset: { x: left } },
          to: { part: null, offset: { x: left, y: pivot - params.beamDiameter / 2 } },
        },
      },
      {
        id: "beam",
        color,
        shape: {
          type: "strut",
          radius: params.beamDiameter / 2,
          from: { part: "rightPost", align: { y: "max" }, offset: { y: params.beamDiameter / 2 } },
          to: { part: "leftPost", align: { y: "max" }, offset: { y: params.beamDiameter / 2 } },
        },
      },
    ],
    sites: [
      {
        id: "ground",
        kind: "surface",
        at: { part: null },
        width: span,
        // The documented swing: twice the pivot height along Z.
        depth: 2 * pivot,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
