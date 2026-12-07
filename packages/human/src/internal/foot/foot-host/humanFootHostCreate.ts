import type {
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootHost,
  IAutoMovieHumanFootPart,
} from "@automovie/interface";

import { HUMAN_REFERENCE_OUTLINES_FOOT } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_FOOT";
import { humanReferenceOutlinesAt } from "../../body-anatomy/reference-outlines/humanReferenceOutlinesAt";
import { HUMAN_TRUNK_ROWS_MAX_GAP } from "../../trunk/trunk-rows/HUMAN_TRUNK_ROWS_MAX_GAP";

/**
 * Construct the same source family at one across scale; public breadth
 * belongs to the group, not this bare host.
 */
export function humanFootHostCreate(
  name: "left" | "right",
  d: IAutoMovieHumanFootFrame.IDimensions,
  frame: IAutoMovieHumanFootHost.IFrame,
  plan: IAutoMovieHumanFootHost.IPlan,
  support: IAutoMovieHumanFootHost.ITransverse,
  transverse: number,
): IAutoMovieHumanFootPart.IInput {
  const L: number = d.length;
  function read(column: string, share: number): number {
    return (
      humanReferenceOutlinesAt(
        HUMAN_REFERENCE_OUTLINES_FOOT,
        column,
        share,
      ) * (column === "lateral" || column === "medial" ? transverse : L)
    );
  }

  // Keep each named measurement and every distinct outline-table row.
  const kept: [string, number][] = plan.named;
  const height: number =
    Math.min(
      ...kept.map(([, s]: [string, number]): number => read("dorsum", s)),
    ) / 2;

  // Each site's box about the axis, its sides in the law's order (up,
  // lateral, down, medial).
  const sites: ICreateSite[] = kept.map(
    ([site, s]: [string, number]): {
      site: string;
      law: IAutoMovieHumanFootPart.ISiteLaw;
    } => ({
      site,
      law: {
        share: s,
        edges: [
          read("dorsum", s) - height,
          read("lateral", s),
          -height,
          -read("medial", s),
        ],
        fullness: { type: "shoulder", shoulder: Math.SQRT2 - 1 },
        plantarJet: { first: 0, second: 0 },
      },
    }),
  );

  // A standing central sole is planar between its contact sites. Shared

  // zero jets express that plane; the closed scalar range includes both

  // heel/forefoot caps without altering a computed loft or skin point.
  return {
    name: `foot.${name}`,
    heel: frame.heel,
    along: frame.along,
    height,
    length: L,
    poles: [0, plan.end],
    sites,
    plantarRange: { minimum: -height, maximum: 0 },
    metatarsal: {
      span: [plan.fifth * L, plan.first * L],
      breadth: d.breadth,
      supports: {
        lateral: support.lateral * transverse,
        medial: support.medial * transverse,
      },
      transverseScale: transverse,
    },
    side: name,
    order: 128,
    gap: HUMAN_TRUNK_ROWS_MAX_GAP,
  };
}

interface ICreateSite {
  site: string;
  law: IAutoMovieHumanFootPart.ISiteLaw;
}
