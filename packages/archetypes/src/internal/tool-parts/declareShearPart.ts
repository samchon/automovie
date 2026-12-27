import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShear } from "../../models/props/tool/AutoMovieArchetypeShear";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import { fingerRing } from "./fingerRing";
import { shearHalf } from "./shearHalf";

/** Diameter of the screw, of the blades' width; an estimate. */
const SCREW: number = 0.5;

const HALVES = [
  { half: "lower", pivotSide: "top", ring: "finger" },
  { half: "upper", pivotSide: "bottom", ring: "thumb" },
] as const;

/**
 * Two shear halves on one screw at the origin. The lower one with the finger's handle stands
 * still, and the upper one with the thumb's opens about the pivot.
 */
export function declareShearPart(
  params: AutoMovieArchetypeShear.IParams,
): IAutoMoviePartAssembly {
  const { bladeWidth, thickness, ringBore, rimWidth } = params;
  const pieces: Record<string, IObjectPart.IPiece> = {
    screw: rodPiece(
      scaled<string>(0.5, params.screw ?? scaled<string>(SCREW, bladeWidth)),
      scaled<string>(2, thickness),
      { matter: params.bladeMatter ?? "steel" },
    ),
  };
  const components: Record<string, IObjectPart.IComponent> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  for (const { half, pivotSide, ring } of HALVES) {
    const on: { readonly on?: string } = half === "upper" ? { on: "pivot" } : {};
    const own = shearHalf({
      bladeLength: params.bladeLength,
      bladeWidth,
      thickness,
      shankLength: params.shankLength,
      handleOffset:
        params.handleOffset ?? sum<string>(scaled<string>(0.5, ringBore), rimWidth),
      overlap: params.overlap,
      matter: params.bladeMatter,
      pivotSide,
      handedness: params.handedness,
    });
    const blade = params[`${half}Blade`];
    const names: Readonly<Record<string, string>> =
      half === "lower" ? { cutEdge: "cutEdge", tip: "tip" } : {};
    if (blade !== undefined)
      components[`${half}Blade`] = { part: blade, ...on, sites: names };
    else {
      for (const [name, piece] of Object.entries(own.pieces))
        pieces[`${half}${name === "blade" ? "Blade" : "Shank"}`] = { ...piece, ...on };
      if (half === "lower") Object.assign(sites, own.sites);
    }
    const handle = params[`${ring}Handle`];
    if (handle !== undefined)
      components[`${ring}Handle`] = {
        part: handle,
        at: own.mount,
        ...on,
        sites: { [`${ring}Ring`]: "grip" },
      };
    else {
      const { piece, site } = fingerRing(
        { ringBore, rimWidth, rimHeight: params.rimHeight, matter: params.handleMatter },
        own.mount,
        on.on,
      );
      pieces[`${ring}Ring`] = piece;
      sites[`${ring}Ring`] = site;
    }
  }
  return declareObjectPart({
    kg: params.kg,
    pieces,
    components,
    sites,
    moves: {
      pivot: {
        type: "hinge",
        range: [0, params.opening],
        turn:
          params.handedness === "left" ? OBJECT_TURNS.Y_TO_NEG_Y : OBJECT_TURNS.IDENTITY,
      },
    },
  });
}
