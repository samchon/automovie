import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanWeb,
  IAutoMovieHumanWebChild,
  IAutoMovieHumanWebColumnPlain,
} from "@automovie/interface";

import type { AutoMovieHumanWebSurface } from "../../../generation/digit/AutoMovieHumanWebSurface";
import { humanSeamAdopt } from "../../seam/seam/humanSeamAdopt";
import { humanSeamQuintic } from "../../seam/seam/humanSeamQuintic";
import { humanWebCurveSampled } from "../../shape-curves/web-curve/humanWebCurveSampled";

/** The surface's laws for a count of rows.
 *
 * @param rows Rows from the parent's ring to the children's sections.
 * @param crestRow The row of the crests. */
export function humanWebSurfaceOf(
  rows: number,
  crestRow: number,
): IPrepared {
  // A row's level in the chart: -1 at the ring, 0 at the crests, and a
  // child's own column's depth over the margin's radius at its section.
  // The levels close on the crest as the square of the row, so the rows run
  // evenly in the chart's `w = sqrt(z)` along the separatrices, where even
  // levels would stretch the cells about the crest by the square root. Below
  // the crest's first rows they run on evenly in depth, or the last row
  // before a child's section would span a fifth of the web.
  function levelOf(
    r: number,
    own: IAutoMovieHumanWebChild,
    web: IAutoMovieHumanWeb,
  ): number {
    return r <= crestRow
      ? -((1 - r / crestRow) ** 2)
      : (own.depth / web.rho) * lower(r);
  }
  const ramp: number = CREST_ROWS / (rows - crestRow);
  function lower(r: number): number {
    const t: number = (r - crestRow) / (rows - crestRow);
    return (Math.hypot(t, ramp) - ramp) / (Math.hypot(1, ramp) - ramp);
  }

  // The row at a level, the inverse of `levelOf`: above the crest from the
  // square law, below it from the hyperbolic spacing.
  function rowOf(
    x: number,
    own: IAutoMovieHumanWebChild,
    web: IAutoMovieHumanWeb,
  ): number {
    if (x <= 0) return crestRow * (1 - Math.sqrt(Math.min(1, -x)));
    const top: number = Math.hypot(1, ramp) - ramp;
    const reach: number = ((x * web.rho) / own.depth) * top + ramp;

    return (
      crestRow +
      (rows - crestRow) * Math.sqrt(Math.max(0, reach * reach - ramp * ramp))
    );
  }

  // A margin's lip at a depth past the ring, as a share of its radius; past
  // the pinch above the ring for a share below zero.
  function lip(
    web: IAutoMovieHumanWeb,
    side: number,
    share: number,
  ): AutoMovieVector3Tuple {
    const theta: number = Math.asin(Math.min(1, Math.max(-1, share)));
    return AutoMovieGeometrySolidVector.add(
      AutoMovieGeometrySolidVector.scale(
        AutoMovieGeometrySolidVector.add(web.A, web.B),
        0.5,
      ),
      AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.scale(
          web.xi,
          side * web.rho * Math.cos(theta),
        ),
        AutoMovieGeometrySolidVector.scale(web.ea, web.rho * Math.sin(theta)),
      ),
    );
  }

  // A column near a web: the translational surface of the web's two
  // separatrices met at its crest, `F(u, v) = D(u) + lip(v) - S`, at
  // `w = u + i v = sqrt(x + i y)`. Near the crest that is the saddle
  // `S + alpha u E_eta + beta v E_xi + rho (u^2 - v^2) E_a`, and on its axes
  // it is the separatrices themselves; its ends are moved onto the column's
  // own ring vertex and arrival in proportion to the level.
  // A column's end levels and their points are the same for every row, so
  // they are read once per column and child.
  function prepareChart(
    col: IAutoMovieHumanWebColumnPlain,
    own: IAutoMovieHumanWebChild,
  ): (r: number) => AutoMovieVector3Tuple {
    function at(x: number): AutoMovieVector3Tuple {
      const h: number = Math.hypot(x, col.y);
      const u: number = Math.sqrt(Math.max(0, (h + x) / 2));
      const v: number =
        Math.sign(col.side) * Math.sqrt(Math.max(0, (h - x) / 2));
      return AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.sub(own.own(col.web.rho * u * u), col.web.S),
        lip(col.web, Math.sign(v) || col.side, 1 - v * v),
      );
    }
    const top: number = levelOf(0, own, col.web);
    const bottom: number = levelOf(rows, own, col.web);
    const topOffset: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      col.p,
      at(top),
    );
    const bottomOffset: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      col.q,
      at(bottom),
    );
    return (r: number): AutoMovieVector3Tuple => {
      const x: number = levelOf(r, own, col.web);
      const f: number = (x - top) / (bottom - top);
      return AutoMovieGeometrySolidVector.add(
        at(x),
        AutoMovieGeometrySolidVector.add(
          AutoMovieGeometrySolidVector.scale(topOffset, 1 - f),
          AutoMovieGeometrySolidVector.scale(bottomOffset, f),
        ),
      );
    };
  }

  // A column away from the webs: the Hermite from the parent's surface to
  // the child's, its rows at the same depths as the chart's levels.
  function plainAt(
    col: IAutoMovieHumanWebColumnPlain,
  ): (
    r: number,
  ) => AutoMovieVector3Tuple {
    const L: number = AutoMovieGeometrySolidVector.norm(
      AutoMovieGeometrySolidVector.sub(col.q, col.p),
    );
    // The quintic Hermite between the two pieces' copied jets at the
    // column's own speed L: it meets the parent's ring and the child's
    // section with their station curves' tangent and curvature, so neither
    // end is a crease ring (G2; a cubic matched tangents only).
    const [, o1, o2] = humanSeamAdopt(col.from, L);
    const [, d1, d2] = humanSeamAdopt(col.to, L);
    const curve = humanWebCurveSampled(
      (u: number): AutoMovieVector3Tuple =>
        humanSeamQuintic(
          [col.p, o1, o2],
          [col.q, d1, d2],
          1,
          u,
        ) as AutoMovieVector3Tuple,
      col.o,
    );
    const total: number = AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(col.q, col.p),
      col.o,
    );
    const crest: number = Math.min(col.rho, (total * crestRow) / rows);
    return (r: number): AutoMovieVector3Tuple =>
      curve(
        r <= crestRow
          ? crest * (1 - (1 - r / crestRow) ** 2)
          : crest + (total - crest) * lower(r),
      );
  }

  return { levelOf, rowOf, lip, prepareChart, plainAt };
}

type IPrepared = AutoMovieHumanWebSurface.IPrepared;

/**
 * Rows below a crest over which its levels close as the square of the row.
 */
const CREST_ROWS: number = 2;
