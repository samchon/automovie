import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSection,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../models/garment/AutoMovieArchetypeSkirt";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import type { ISkirtQuarter } from "./ISkirtQuarter";
import { declareSkirt } from "./declareSkirt";

type Formula = IAutoMovieGarmentDeclaration.Formula;
type Figure = IAutoMovieGarmentDeclaration.IFigure;
type Quarter = (typeof GARMENT_QUARTERS)[number];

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
  const hipDrop: Formula = below(waist, hip);
  const profile = (style.profile ?? []).map(({ section, ease }, i) => ({
    section,
    ease,
    path: `profile[${i}]`,
    id: `profile.${i}`,
  }));
  const quarter = (name: Quarter): ISkirtQuarter => {
    const { centre, depth, waistEase, hipEase } = style[name];
    return {
      centre,
      depth,
      waist: { sum: [waist[name], waistEase] },
      hip: {
        most: [
          { sum: [hip[name], hipEase] },
          ...profile.map(({ section, ease }) => ({
            sum: [section[name], ease[name]],
          })),
        ],
      },
    };
  };
  const quarters = {
    frontLeft: quarter("frontLeft"),
    frontRight: quarter("frontRight"),
    backLeft: quarter("backLeft"),
    backRight: quarter("backRight"),
  };
  // What each controlling section states for its limits.
  const figures: readonly Figure[] = profile.flatMap(
    ({ section, ease, id }): Figure[] => [
      { id: `${id}.drop`, value: below(waist, section) },
      // Above zero while the section lies between the waist and the hip.
      {
        id: `${id}.between`,
        value: {
          least: [
            `${id}.drop`,
            { sum: ["hipDrop", { product: [-1, `${id}.drop`] }] },
          ],
        },
      },
      ...GARMENT_QUARTERS.map(
        (name): Figure => ({
          id: `${id}.${name}`,
          value: { sum: [section[name], ease[name]] },
        }),
      ),
      ...PANELS.map(
        ({ piece, quarters: own }): Figure => ({
          id: `${id}.${piece}`,
          value: { sum: own.map((name) => `${id}.${name}`) },
        }),
      ),
    ],
  );
  return declareSkirt(
    { ...style, hipDrop, ...quarters },
    [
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
      ...profile.flatMap(({ section, path, id }): IAutoMovieGarmentLimit[] => [
        {
          path: `${path}.section`,
          value: { at: 0, plus: { [`${id}.drop`]: 1 } },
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
            value: { at: 0, plus: { [`${id}.${name}`]: 1 } },
            above: 0,
            reason: "the eased arc stays positive",
          },
        ]),
        // The side runs in above the hip and out below it.
        ...PANELS.map(
          ({ piece }): IAutoMovieGarmentLimit => ({
            path: `${path}.section`,
            when: { figure: `${id}.between`, positive: true },
            value: {
              across: [
                {
                  piece,
                  point: { x: 0, y: { at: 0, plus: { [`${id}.drop`]: -1 } } },
                },
              ],
            },
            minimum: `${id}.${piece}`,
            reason:
              "both quarters of a panel admit the eased arcs at each section",
          }),
        ),
      ]),
    ],
    figures,
  );
}

/** How far a section lies below the waist's. */
function below(
  waist: IAutoMovieGarmentSection,
  section: IAutoMovieGarmentSection,
): Formula {
  return { sum: [waist.center.y, { product: [-1, section.center.y] }] };
}
