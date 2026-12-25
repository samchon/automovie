import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import { inclined } from "../authored-measures/inclined";

const LENGTH: IAutoMovieModelLimit = {
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "A physical part has positive length",
};
const CLEARANCE: IAutoMovieModelLimit = {
  unit: "m",
  minimum: 0,
  maximum: null,
  source: "An equipment clearance cannot be negative",
};

/** Fit each authored field to the selected animal's measured dimensions. */
export function declareEquipmentDraw(
  lead: AutoMovieArchetypeQuadrupedLead.IParams | undefined,
  equipment: AutoMovieArchetypeQuadrupedEquipment.IParams | undefined,
): Pick<IAutoMovieModelDraw, "units" | "fixed" | "limits" | "laws"> {
  const yoke = equipment?.yoke;
  const pack = equipment?.pack;
  return {
    units: {
      collarWidth: "m", "lead.thickness": "m", "lead.leadRadius": "m", "lead.leadLength": "m",
      "yoke.width": "m", "yoke.radius": "m", "yoke.clearance": "m", "yoke.neckAt": "m",
      "yoke.hook.radius": "m", "yoke.hook.depth": "m", "yoke.hook.opening": "m",
      "pack.width": "m", "pack.length": "m", "pack.railRadius": "m", "pack.thickness": "m",
      "pack.clearance": "m", "pack.hook.radius": "m", "pack.hook.opening": "m", "pack.hook.depth": "m",
      yokeRun: "m", yokeStart: "m", yokeSpan: "m", padHeight: "m", padLength: "m",
      railRadiusLimit: "m", hookOpeningLimit: "m",
    },
    fixed: {
      collarWidth: lead?.width, "lead.thickness": lead?.thickness,
      "lead.leadRadius": lead?.leadRadius, "lead.leadLength": lead?.leadLength,
      "yoke.width": yoke?.width, "yoke.radius": yoke?.radius, "yoke.clearance": yoke?.clearance,
      "yoke.neckAt": yoke?.neckAt, "yoke.hook.radius": yoke?.hook.radius,
      "yoke.hook.opening": yoke?.hook.opening, "yoke.hook.depth": yoke?.hook.depth,
      "pack.width": pack?.width, "pack.length": pack?.length, "pack.railRadius": pack?.railRadius,
      "pack.thickness": pack?.thickness, "pack.clearance": pack?.clearance,
      "pack.hook.radius": pack?.hook.radius, "pack.hook.opening": pack?.hook.opening,
      "pack.hook.depth": pack?.hook.depth,
    },
    limits: {
      ...(lead === undefined ? {} : {
        collarWidth: { ...LENGTH, maximum: "neckLength", source: "The collar fits on the neck" },
        "lead.thickness": LENGTH, "lead.leadLength": LENGTH,
        "lead.leadRadius": { ...LENGTH, maximum: Number.MAX_VALUE / 2, source: "A finite grip diameter" },
      }),
      ...(yoke === undefined ? {} : {
        "yoke.radius": LENGTH, "yoke.clearance": CLEARANCE,
        "yoke.width": { unit: "m", minimum: "yokeSpan", maximum: null, source: "The beam spans the neck and its clearance" },
        "yoke.neckAt": { unit: "m", minimum: "yokeStart", maximum: "neckLength", source: "The whole bearing fits on the pitched neck" },
        "yoke.hook.radius": { ...LENGTH, maximum: "yoke.radius", source: "The hitch fits its beam" },
        "yoke.hook.depth": LENGTH, "yoke.hook.opening": LENGTH,
      } as const),
      ...(pack === undefined ? {} : {
        "pack.thickness": LENGTH, "pack.clearance": CLEARANCE,
        "pack.width": { ...LENGTH, maximum: "padHeight", source: "The pads stay on the barrel above ground" },
        "pack.length": { ...LENGTH, maximum: "padLength", source: "The pads fit behind the neck and between the rails" },
        "pack.railRadius": { ...LENGTH, maximum: "railRadiusLimit", source: "A rail fits the thickness of its pad" },
        "pack.hook.radius": { ...LENGTH, maximum: "pack.railRadius", source: "A hook fits its rail" },
        "pack.hook.opening": { ...LENGTH, maximum: "hookOpeningLimit", source: "The hook fits between the ends of the pad" },
        "pack.hook.depth": LENGTH,
      }),
    },
    laws: {
      ...(yoke === undefined ? {} : {
        yokeRun: { operator: "+", left: { dimension: "yoke.radius" }, right: { dimension: "yoke.clearance" } },
        yokeStart: inclined("yokeRun", "neckPitch"),
        yokeSpan: { operator: "*", left: 2, right: {
          operator: "+", left: { dimension: "neckRadius" }, right: { dimension: "yokeRun" },
        } },
      } as const),
      ...(pack === undefined ? {} : {
        padHeight: { operator: "*", left: 2, right: {
          operator: "min", left: { dimension: "barrelDepthRadius" },
          right: { operator: "-", left: { dimension: "backHeight" }, right: { dimension: "barrelDepthRadius" } },
        } },
        padLength: { operator: "-", left: { dimension: "trunkLength" }, right: {
          operator: "*", left: 2, right: {
            operator: "+", left: { dimension: "neckRadius" }, right: { dimension: "pack.railRadius" },
          },
        } },
        railRadiusLimit: { operator: "/", left: { dimension: "pack.thickness" }, right: 2 },
        hookOpeningLimit: { operator: "-", left: { dimension: "pack.length" },
          right: { operator: "*", left: 4, right: { dimension: "pack.hook.radius" } } },
      } as const),
    },
  };
}
