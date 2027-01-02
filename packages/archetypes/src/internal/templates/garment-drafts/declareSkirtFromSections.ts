import { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSection,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt } from "../../../templates/garments/AutoMovieArchetypeSkirt";
import { GARMENT_QUARTERS } from "../garments/AutoMovieArchetypeSkirt/garment-pattern/GARMENT_QUARTERS";
import { sectionArc } from "../garments/AutoMovieArchetypeSkirt/garment-pattern/sectionArc";
import { sectionLimits } from "../garments/AutoMovieArchetypeSkirt/garment-pattern/sectionLimits";
import { AutoMovieArchetypeSkirtBlock } from "../../../templates/garments/AutoMovieArchetypeSkirtBlock";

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
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the wider of two
 *   sections governs
 */
export function declareSkirtFromSections(
  location: IAutoMovieCompilerLocation | undefined,
  waist: string | IAutoMovieGarmentSection,
  hip: string | IAutoMovieGarmentSection,
  style: AutoMovieArchetypeSkirt.IStyle,
): IAutoMovieGarmentDeclaration {
  const hipDrop: Formula = below(waist, hip);
  const profile = (style.profile ?? []).map(({ section, ease }, i) => ({
    section,
    ease,
    path: `profile[${i}]`,
    id: `profile.${i}`,
  }));
  // Each limit reads the same eased arc as the widest-quarter selection.
  const arcs: Figure[] = [
    ...GARMENT_QUARTERS.map((name): Figure => ({
      id: `hip.${name}`,
      value: { type: "sum", values: [sectionArc(hip, name), style[name].hipEase] },
    })),
    ...profile.flatMap(({ section, ease, id }) =>
      GARMENT_QUARTERS.map((name): Figure => ({
        id: `${id}.${name}`,
        value: { type: "sum", values: [sectionArc(section, name), ease[name]] },
      })),
    ),
  ];
  const quarter = (name: Quarter): AutoMovieArchetypeSkirt.IBlockQuarter => {
    const { centre, depth, waistEase } = style[name];
    return {
      centre,
      depth,
      waist: { type: "sum", values: [sectionArc(waist, name), waistEase] },
      hip: {
        type: "most", values: [
          `hip.${name}`,
          ...profile.map(({ id }) => `${id}.${name}`),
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
    ({ section, id }): Figure[] => [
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
      ...PANELS.map(
        ({ piece, quarters: own }): Figure => ({
          id: `${id}.${piece}`,
          value: { type: "sum", values: own.map((name) => `${id}.${name}`) },
        }),
      ),
    ],
  );
  const skirt = AutoMovieArchetypeSkirtBlock.block({ ...style, hipDrop, ...quarters });
  const limits: readonly IAutoMovieGarmentLimit[] = [
    ...sectionLimits("waist", waist),
    ...sectionLimits("hip", hip),
    ...GARMENT_QUARTERS.map((name): IAutoMovieGarmentLimit => ({
      path: `${name}.hipEase`,
      value: { at: 0, plus: { [`hip.${name}`]: 1 } },
      above: 0,
      reason: "each eased hip arc stays positive before widening for the profile",
    })),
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
  ];
  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id: "skirt", density: style.density, fabric: style.fabric, spacing: style.spacing,
    // Declare input arcs before the skirt reads them. Profile depths and widths
    // follow the skirt because the between condition reads its hip drop.
    parts: [{ limits, figures: arcs }, skirt, { figures }],
  });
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
