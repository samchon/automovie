import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSection,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { declareSkirt } from "./declareSkirt";

/** Each panel with its own two quarters. */
const PANELS = [
  { piece: "front", quarters: ["frontLeft", "frontRight"] },
  { piece: "back", quarters: ["backLeft", "backRight"] },
] as const;

/**
 * A skirt sized by two sections of one wearer. Each quarter keeps its own arcs
 * and ease, and the widest section below the waist governs its hip, as
 * `designs/penelope/src/shape.mjs` 103-105 of freesewing/freesewing
 * `8a8de5a271` (MIT, Joost De Cock) has the wider of two sections govern.
 */
export function declareSkirtFromSections(
  waist: IAutoMovieGarmentSection,
  hip: IAutoMovieGarmentSection,
  style: Skirt.IStyle,
): IAutoMovieGarmentDeclaration {
  const hipDrop: number = waist.center.y - hip.center.y;
  const profile = (style.profile ?? []).map(({ section, ease }, i) => ({
    section,
    ease,
    path: `profile[${i}]`,
    drop: waist.center.y - section.center.y,
  }));
  const quarter = (name: (typeof GARMENT_QUARTERS)[number]): Skirt.IQuarter => {
    const { centre, depth, waistEase, hipEase } = style[name];
    return {
      centre,
      depth,
      waist: waist[name] + waistEase,
      hip: Math.max(
        hip[name] + hipEase,
        ...profile.map(({ section, ease }) => section[name] + ease[name]),
      ),
    };
  };
  const quarters = {
    frontLeft: quarter("frontLeft"),
    frontRight: quarter("frontRight"),
    backLeft: quarter("backLeft"),
    backRight: quarter("backRight"),
  };
  return declareSkirt({ ...style, hipDrop, ...quarters }, [
    ...garmentLimits("waist", waist, GARMENT_QUARTERS, {
      above: 0,
      reason: "a skin arc is positive",
    }),
    ...garmentLimits("hip", hip, GARMENT_QUARTERS, {
      above: 0,
      reason: "a skin arc is positive",
    }),
    ...GARMENT_QUARTERS.flatMap((name) =>
      garmentLimits(name, style[name], ["waistEase", "hipEase"], {
        reason: "an ease is a finite length",
      }),
    ),
    ...profile.flatMap(({ drop, section, ease, path }) => [
      {
        path: `${path}.section`,
        value: drop,
        above: 0,
        maximum: style.length,
        reason: "a controlling section lies below the waist, down to the hem",
      },
      ...GARMENT_QUARTERS.flatMap((name): IAutoMovieGarmentLimit[] => [
        {
          path: `${path}.section.${name}`,
          value: section[name],
          above: 0,
          reason: "a skin arc is positive",
        },
        {
          path: `${path}.ease.${name}`,
          value: section[name] + ease[name],
          above: 0,
          reason: "the eased arc stays positive",
        },
      ]),
      // The side runs in above the hip and out below it.
      ...(drop > 0 && drop < hipDrop
        ? PANELS.map(({ piece, quarters: own }): IAutoMovieGarmentLimit => ({
            path: `${path}.section`,
            value: { across: [{ piece, point: { x: 0, y: -drop } }] },
            minimum: own.reduce((sum, name) => sum + section[name] + ease[name], 0),
            reason: "both quarters of a panel admit the eased arcs at each section",
          }))
        : []),
    ]),
  ]);
}
