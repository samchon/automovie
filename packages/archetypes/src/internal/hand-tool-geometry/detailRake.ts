import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sectionedForm } from "../detail-forms/sectionedForm";
import { tinesForm } from "../device-parts/tinesForm";
import { GROUND_TOOL_DRESSES } from "./GROUND_TOOL_DRESSES";
import { RAKE_COMB } from "./RAKE_COMB";
import { RAKE_FORMS } from "./RAKE_FORMS";

/** The thinned tines of a rake or the ground blade of a hoe, and the handle in its socket. */
export function detailRake(
  params: AutoMovieArchetypeRake.IParams,
): {
  drawings: AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];
  group?: IAutoMovieModelDeclaration.IGroup<Dimension>;
} {
  const bladed = (params.form ?? RAKE_FORMS[params.kind]).head === "blade";
  const width = quantity<Dimension>("width");
  const headSize = quantity<Dimension>("headSize");
  const reach = quantity<Dimension>("reach");
  const thickness = quantity<Dimension>("thickness");
  const bladeHeight = quantity<Dimension>("bladeHeight");
  const root = scaled<Dimension>(RAKE_COMB.root, headSize);
  const blade = (up: number, wide: number, thick: number) => {
    const middle = sum<Dimension>(
      scaled<Dimension>(difference<never>(1, up), reach),
      scaled<Dimension>(difference<never>(up, 0.5), thickness),
    );
    const [x, z] = [
      (side: 1 | -1) => scaled(scaled<Dimension>(scaled<Dimension>(0.5, side), wide), width),
      (side: 1 | -1) => sum(middle, scaled(scaled<Dimension>(scaled<Dimension>(0.5, side), thick), thickness)),
    ];
    return {
      y: scaled(up, bladeHeight),
      corners: [[x(-1), z(-1)], [x(1), z(-1)], [x(1), z(1)], [x(-1), z(1)]] as const,
    };
  };
  const tines = bladed
    ? undefined
    : tinesForm<Dimension>({
        teeth: params.tines ?? RAKE_COMB.tines,
        gap: params.tineGap ?? RAKE_COMB.gap,
        width,
        root,
        end: sum(root, reach),
        thickness,
        tip: 0.45,
      });
  // The hoe's corners are worn and its blade thins toward the edge.
  const form = tines?.form ?? sectionedForm<Dimension>([
    blade(0, 0.94, 0.2),
    blade(0.05, 1, 0.5),
    blade(0.15, 1, 1),
    blade(0.7, 1, 1),
    blade(1, 0.9, 1),
  ]);
  return {
    ...(tines === undefined ? {} : { group: tines.group }),
    drawings: [
      { part: "tines", form },
      { part: "handle", form: GROUND_TOOL_DRESSES.pole },
    ],
  };
}

type Dimension = AutoMovieArchetypeRake.Dimension;
