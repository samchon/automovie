import type { IAutoMovieModelDeclaration, IAutoMovieModelShapeLoft } from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { product } from "../object-parts/product";
import type { ISwordBladeSection } from "./ISwordBladeSection";

/** Shares of the body between the shoulder and the foot of the point. */
const BENDS = [0.2, 0.4, 0.6, 0.8] as const;

type Ratio = IAutoMovieModelDeclaration.IExpression<never>;

/** A line along one flat, with its corresponding place across the blunt end. */
interface ILine {
  readonly share: Ratio;
  readonly tip: Ratio;
  readonly face: "edge" | "back" | "ridge" | "rim" | "bottom";
  readonly enabled?: Ratio;
}

const above = (left: Ratio, right: Ratio): Ratio => ({ operator: ">", left, right });

/**
 * Declare the candidate sections and their correspondence. The solid goes from the true
 * edge to the back on the positive X flat. The drawing winds in the opposite direction.
 * Geometry selects and orders both axes of the loft after binding the measurements.
 */
export function swordBladeSections<D extends string>(
  shape: AutoMovieArchetypeSword.IShape,
  width: IAutoMovieModelDeclaration.IExpression<D>,
  winding: 1 | -1,
): {
  readonly sections: readonly ISwordBladeSection<D>[];
  readonly order: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeLoft.IOrder, D>;
} {
  const { fuller, ridge, narrowing, thinning, pointLength } = shape;
  const foot = difference<never>(1, pointLength);
  const half = scaled<never>(0.5, shape.edgeThickness);
  const edge: ILine = { share: 0.5, tip: 1, face: "edge" };
  const back: ILine = { share: -0.5, tip: -1, face: "back" };
  const lines = (): readonly ILine[] => {
    if (fuller === null) return [edge, { share: ridge, tip: 0, face: "ridge" }, back];
    const radius = scaled<never>(0.5, fuller.width);
    const front = sum<never>(fuller.place, radius);
    const rear = difference<never>(fuller.place, radius);
    const ahead = above(ridge, front);
    const behind = above(rear, ridge);
    const outside = sum<never>(ahead, behind);
    const inside = scaled<never>(above(front, ridge), above(ridge, rear));
    // A ridge inside the hollow becomes its bottom. A ridge on a rim belongs to that rim.
    const bottom = sum<never>(fuller.place, scaled<never>(inside, difference<never>(ridge, fuller.place)));
    // Five lines and a possible sixth share the blunt end at equal pitches.
    const pitch = quotient<never>(2, sum<never>(4, outside));
    const tip = (step: number): Ratio =>
      difference<never>(1, scaled<never>(pitch, sum<never>(step, ahead)));
    return [
      edge,
      { share: front, tip: tip(1), face: "rim" },
      { share: bottom, tip: tip(2), face: "bottom" },
      { share: rear, tip: tip(3), face: "rim" },
      back,
      {
        share: ridge,
        tip: scaled<never>(difference<never>(ahead, behind), difference<never>(1, pitch)),
        face: "ridge",
        enabled: outside,
      },
    ];
  };
  const flat = lines();
  const outline = ([1, -1] as const).flatMap((side) => flat.map((line) => ({ side, line })));
  const knots = outline.map(({ side, line: { share, enabled } }) => ({
    at: scaled<never>(winding, side === 1 ? difference<never>(0.5, share) : sum<never>(2.5, share)),
    ...(enabled === undefined ? {} : { enabled }),
  }));

  const section = (
    at: Ratio,
    broad: Ratio,
    thick: Ratio,
    lean: Ratio,
    enabled?: Ratio,
  ): ISwordBladeSection<D> => {
    const middle = sum<D>(
      product<D>(shape.curve, at, difference<never>(1, at)),
      product<D>(0.5, shape.pointPlace, lean, width),
    );
    const peak = product<never>(0.5, shape.thickness, thick);
    const spine = shape.double ? half : scaled<never>(shape.spine, peak);
    const thickness = ({ face, share }: ILine): Ratio => {
      if (face === "edge") return half;
      if (face === "back") return spine;
      if (face === "ridge") return peak;
      // Each plane loses thickness only on its side of the ridge.
      const fall = (from: Ratio, to: Ratio, side: number, end: Ratio): Ratio =>
        product<never>(
          larger<never>(0, difference<never>(from, to)),
          quotient<never>(difference<never>(peak, end), difference<never>(0.5, scaled<never>(side, ridge))),
        );
      const ground = difference<never>(peak, sum<never>(
        fall(share, ridge, 1, half),
        fall(ridge, share, -1, spine),
      ));
      if (face !== "bottom" || fuller === null) return ground;
      const runout = quotient<never>(
        difference<never>(fuller.ends, at),
        difference<never>(fuller.ends, fuller.full),
      );
      const depth = scaled<never>(fuller.depth, smaller<never>(1, larger<never>(0, runout)));
      return scaled<never>(difference<never>(1, depth), ground);
    };
    return {
      at,
      ...(enabled === undefined ? {} : { enabled }),
      corners: outline.map(({ side, line }) => ({
        x: scaled<never>(side, thickness(line)),
        z: sum<D>(middle, product<D>(line.share, broad, width)),
      })),
    };
  };
  const body = (at: Ratio, share: Ratio, enabled?: Ratio): ISwordBladeSection<D> =>
    section(
      at,
      difference<never>(1, scaled<never>(share, difference<never>(1, narrowing))),
      difference<never>(1, scaled<never>(share, difference<never>(1, thinning))),
      scaled<never>(share, narrowing),
      enabled,
    );
  const rounded = scaled<never>(narrowing, shape.pointFullness);
  const sections: readonly ISwordBladeSection<D>[] = [
    body(0, 0),
    body(foot, 1),
    ...BENDS.map((share) => body(scaled<never>(share, foot), share, above(shape.curve, 0))),
    ...(fuller === null ? [] : [fuller.full, fuller.ends].map((at) =>
      body(at, quotient<never>(at, foot), scaled<never>(above(at, 0), above(foot, at))),
    )),
    section(difference<never>(1, scaled<never>(0.5, pointLength)), rounded, thinning, rounded),
    {
      at: 1,
      corners: outline.map(({ side, line }) => ({
        x: scaled<never>(side, half),
        z: scaled<never>(line.tip, half),
      })),
    },
  ];
  return {
    sections,
    order: {
      sections: sections.map(({ at, enabled }) => ({ at, ...(enabled === undefined ? {} : { enabled }) })),
      knots,
    },
  };
}
