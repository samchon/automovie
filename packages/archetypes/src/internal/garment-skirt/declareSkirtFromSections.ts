import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSection,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../models/garment/AutoMovieArchetypeSkirt";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sectionArc } from "../garment-pattern/sectionArc";
import { sectionLimits } from "../garment-pattern/sectionLimits";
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
 * and ease, and the widest section below the waist governs its hip.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/penelope/src/shape.mjs`
 *   103-105: the wider of two sections governs.
 */
export function declareSkirtFromSections(
  location: IAutoMovieCompilerLocation | undefined,
  waist: string | IAutoMovieGarmentSection,
  hip: string | IAutoMovieGarmentSection,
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
      waist: { type: "sum", values: [sectionArc(waist, name), waistEase] },
      hip: {
        type: "most", values: [
          { type: "sum", values: [sectionArc(hip, name), hipEase] },
          ...profile.map(({ section, ease }): Formula => ({
            type: "sum", values: [sectionArc(section, name), ease[name]],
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
          type: "least", values: [
            `${id}.drop`,
            { type: "sum", values: ["hipDrop", { type: "product", values: [-1, `${id}.drop`] }] },
          ],
        },
      },
      ...GARMENT_QUARTERS.map(
        (name): Figure => ({
          id: `${id}.${name}`,
          value: { type: "sum", values: [sectionArc(section, name), ease[name]] },
        }),
      ),
      ...PANELS.map(
        ({ piece, quarters: own }): Figure => ({
          id: `${id}.${piece}`,
          value: { type: "sum", values: own.map((name) => `${id}.${name}`) },
        }),
      ),
    ],
  );
  return declareSkirt(
    location,
    { ...style, hipDrop, ...quarters },
    [
      ...sectionLimits("waist", waist),
      ...sectionLimits("hip", hip),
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
        ...sectionLimits(`${path}.section`, section),
        ...GARMENT_QUARTERS.flatMap((name): IAutoMovieGarmentLimit[] => [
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
  waist: string | IAutoMovieGarmentSection,
  section: string | IAutoMovieGarmentSection,
): Formula {
  const height = (source: string | IAutoMovieGarmentSection): Formula =>
    typeof source === "string"
      ? { type: "section-height", section: source }
      : source.center.y;
  return {
    type: "sum",
    values: [height(waist), { type: "product", values: [-1, height(section)] }],
  };
}
