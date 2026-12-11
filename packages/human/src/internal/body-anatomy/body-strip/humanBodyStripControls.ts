import {
  AutoMovieEngineLoftJet,
  AutoMovieEngineSolidVector,
  AutoMovieEngineSplineCurve,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyStrip,
  IAutoMovieHumanSeamConstruction,
  IAutoMovieHumanSurfaceAppendage,
  IAutoMovieLoftChain,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanLimbFrameUnit } from "../../kinematics/limb-frame/humanLimbFrameUnit";
import { humanSeamAdopt } from "../../seam/seam/humanSeamAdopt";
import { humanSeamSquare } from "../../seam/seam/humanSeamSquare";
import { HumanBodyStripH } from "./HumanBodyStripH";
import { humanBodyStripAcross, humanBodyStripJet } from "./humanBodyStripAcross";
import { humanBodyStripArc } from "./humanBodyStripArc";
import { humanBodyStripSurface } from "./humanBodyStripSurface";

/**
 * Control rows of the strip's column at ring phase u, from the appendage
 * (first) to the base (last).
 *
 * @param base Base chain.
 * @param appendage Appendage chain.
 * @param root Root description, its reach and interior rows.
 * @param u Ring phase and loop parameter, radians.
 * @param sense Turning sense of the loop in the (phase, station) plane.
 */
export function humanBodyStripControls(
  base: IAutoMovieLoftChain,
  appendage: IAutoMovieLoftChain,
  root: IAutoMovieHumanSurfaceAppendage,
  u: number,
  sense: number,
): IAutoMovieResult<AutoMovieVector3Tuple[], IAutoMovieGeometryError, null> {
  const centre = column(
    base,
    appendage,
    root,
    u,
    sense,
  );
  if (!centre.success) return centre;
  const c = centre.value;
  const rows: number[][] = root.rows ?? [];
  const n: number = 6 + rows.length;
  const h: number = 1 / (n - 3);
  const out: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(n);

  // Edge rows from the clamped B-spline's end derivatives.
  // Each edge's arclength jet, copied at the edge speed l (rule J1).
  const [, firstFrom, secondFrom] = humanSeamAdopt(
    { point: c.A, tangent: c.a1, curvature: c.a2 },
    c.l,
  );
  const [, firstTo, secondTo] = humanSeamAdopt(
    { point: c.C, tangent: c.c1, curvature: c.c2 },
    c.l,
  );
  const a1 = vector(firstFrom);
  const a2 = vector(secondFrom);
  const c1 = vector(firstTo);
  const c2 = vector(secondTo);
  out[0] = c.A;
  out[1] = AutoMovieEngineSolidVector.sum(c.A, AutoMovieEngineSolidVector.scale(a1, h / 3));
  out[2] = AutoMovieEngineSolidVector.sum(c.A, AutoMovieEngineSolidVector.scale(a1, h), AutoMovieEngineSolidVector.scale(a2, (h * h) / 3));
  out[n - 1] = c.C;
  out[n - 2] = AutoMovieEngineSolidVector.sum(c.C, AutoMovieEngineSolidVector.scale(c1, -h / 3));
  out[n - 3] = AutoMovieEngineSolidVector.sum(c.C, AutoMovieEngineSolidVector.scale(c1, -h), AutoMovieEngineSolidVector.scale(c2, (h * h) / 3));

  // Interior rows: the blend at each row's Greville abscissa, offset in
  // the blend's frame there; the tangent along the ring is the difference
  // of the blends of the neighbouring columns.
  if (rows.length > 0) {
    const delta: number = 1e-4;
    const before = column(
      base,
      appendage,
      root,
      u - delta,
      sense,
    );
    if (!before.success) return before;
    const after = column(
      base,
      appendage,
      root,
      u + delta,
      sense,
    );
    if (!after.success) return after;
    const low = before.value;
    const high = after.value;
    rows.forEach((row: number[], r: number): void => {
      const i: number = 3 + r;
      function knot(j: number): number {
        return Math.min(1, Math.max(0, (j - 3) * h));
      }
      const xi: number = (knot(i + 1) + knot(i + 2) + knot(i + 3)) / 3;
      const e1: AutoMovieVector3Tuple = humanLimbFrameUnit(
        AutoMovieEngineSolidVector.sum(blend(high, xi, 0), AutoMovieEngineSolidVector.scale(blend(low, xi, 0), -1)),
      );
      const normal: AutoMovieVector3Tuple = humanLimbFrameUnit(AutoMovieEngineSolidVector.cross(e1, blend(c, xi, 1)));
      const e3: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(e1, normal);
      const M: number = row.length / 3;
      const ab =
        AutoMovieEngineSplineCurve.evaluate(row.slice(0, 2 * M), M, u);
      const cc: number = AutoMovieEngineSplineCurve.evaluate(
        [...row.slice(2 * M), ...row.slice(2 * M)],
        M,
        u,
      )[0];
      out[i] = AutoMovieEngineSolidVector.sum(
        blend(c, xi, 0),
        AutoMovieEngineSolidVector.scale(e1, ab[0]),
        AutoMovieEngineSolidVector.scale(normal, ab[1]),
        AutoMovieEngineSolidVector.scale(e3, cc),
      );
    });
  }
  return { success: true, value: out };
}

/** Read the three world components preserved by arclength jet adoption. */
function vector(v: readonly number[]): AutoMovieVector3Tuple {
  return [v[0]!, v[1]!, v[2]!];
}

/**
 * The column at ring phase u: the appendage's end point and outward
 * station derivatives, the root loop's base point and its derivatives
 * across the loop away from the hole, and the edge length.
 */
function column(
  base: IAutoMovieLoftChain,
  appendage: IAutoMovieLoftChain,
  root: IAutoMovieHumanSurfaceAppendage,
  u: number,
  sense: number,
): IAutoMovieResult<IAutoMovieHumanBodyStrip.IColumn, IAutoMovieGeometryError, null> {
  const end: number =
    root.end === "bottom"
      ? appendage.layers[0]!.y
      : appendage.layers[appendage.layers.length - 1]!.y;
  const outward: number = root.end === "bottom" ? -1 : 1;
  const appendagePoint = humanBodyStripSurface(appendage, end, u);
  if (!appendagePoint.success) return appendagePoint;
  const A = appendagePoint.value;
  const appendageJet = station(appendage, end, u, outward, A);
  if (!appendageJet.success) return appendageJet;
  const [s, remainder, ds, dr] = AutoMovieEngineSplineCurve.evaluate(
    root.root,
    root.root.length / 2,
    u,
  );
  // A loop winding round the base's cap pole turns its phase once.
  const winding: number = root.winding ?? 0;
  const t: number = remainder + winding * u;
  const dt: number = dr + winding;
  const basePoint = humanBodyStripSurface(base, s, t);
  if (!basePoint.success) return basePoint;
  const C = basePoint.value;

  // Chart direction across the loop, away from its inside: the tangent
  // (dt, ds) in (phase, station) turned clockwise, (ds, -dt), made square
  // to the loop on the skin by the base's metric (rule J4 with alpha 1).
  // Turned in the chart alone, it stood far off square wherever phase and
  // station differ in scale, and swung through a right angle within 1e-4
  // rad of the loop's station extremes.
  const sampledBaseJet = humanBodyStripJet(base, s, t);
  if (!sampledBaseJet.success) return sampledBaseJet;
  const baseMetric = metric(base, s, t, sampledBaseJet.value);
  if (!baseMetric.success) return baseMetric;
  const [wt, ws] = humanSeamSquare(
    baseMetric.value,
    [sense * ds, -sense * dt],
    [dt, ds],
  );
  const baseJet = humanBodyStripAcross(base, s, t, wt, ws, sampledBaseJet.value);
  if (!baseJet.success) return baseJet;
  return {
    success: true,
    value: {
      A,
      a1: appendageJet.value.tangent,
      a2: appendageJet.value.curvature,
      C,
      c1: baseJet.value.tangent,
      c2: baseJet.value.curvature,
      l: root.reach * Math.hypot(...AutoMovieEngineSolidVector.sum(C, AutoMovieEngineSolidVector.scale(A, -1))),
    },
  };
}

/**
 * First fundamental form `[P_t . P_t, P_t . P_s, P_s . P_s]` of a chain at
 * a chart point, phase first: from its jet where it carries one, otherwise
 * from central differences of its points over H mm of station and
 * 1e-4 rad of phase.
 */
function metric(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
  jet: IAutoMovieLoftSurfaceJet | null,
): IAutoMovieResult<IAutoMovieHumanSeamConstruction.SquareMetric, IAutoMovieGeometryError, null> {
  let Pt: AutoMovieVector3Tuple;
  let Ps: AutoMovieVector3Tuple;
  if (jet !== null) {
    Pt = jet.t;
    Ps = jet.s;
  } else {
    const phaseHi = humanBodyStripSurface(chain, s, t + 1e-4);
    if (!phaseHi.success) return phaseHi;
    const phaseLo = humanBodyStripSurface(chain, s, t - 1e-4);
    if (!phaseLo.success) return phaseLo;
    const stationHi = humanBodyStripSurface(chain, s + HumanBodyStripH, t);
    if (!stationHi.success) return stationHi;
    const stationLo = humanBodyStripSurface(chain, s - HumanBodyStripH, t);
    if (!stationLo.success) return stationLo;
    Pt = AutoMovieEngineSolidVector.scale(
      AutoMovieEngineSolidVector.sum(
        phaseHi.value,
        AutoMovieEngineSolidVector.scale(phaseLo.value, -1),
      ),
      1 / 2e-4,
    );
    Ps = AutoMovieEngineSolidVector.scale(
      AutoMovieEngineSolidVector.sum(stationHi.value, AutoMovieEngineSolidVector.scale(stationLo.value, -1)),
      1 / (2 * HumanBodyStripH),
    );
  }
  return {
    success: true,
    value: [
      AutoMovieEngineSolidVector.dot(Pt, Pt),
      AutoMovieEngineSolidVector.dot(Pt, Ps),
      AutoMovieEngineSolidVector.dot(Ps, Ps),
    ],
  };
}

/**
 * Quintic Hermite blend of a column's edges at w (`order` 0) or its w
 * derivative (`order` 1): weights of the start point, start tangent,
 * start second derivative, end second derivative, end tangent, end point.
 */
function blend(
  c: IAutoMovieHumanBodyStrip.IColumn,
  w: number,
  order: 0 | 1,
): AutoMovieVector3Tuple {
  const w2: number = w * w;
  const w3: number = w2 * w;
  const w4: number = w3 * w;
  const h: number[] =
    order === 0
      ? [
          1 - 10 * w3 + 15 * w4 - 6 * w4 * w,
          w - 6 * w3 + 8 * w4 - 3 * w4 * w,
          0.5 * w2 - 1.5 * w3 + 1.5 * w4 - 0.5 * w4 * w,
          0.5 * w3 - w4 + 0.5 * w4 * w,
          -4 * w3 + 7 * w4 - 3 * w4 * w,
          10 * w3 - 15 * w4 + 6 * w4 * w,
        ]
      : [
          -30 * w2 + 60 * w3 - 30 * w4,
          1 - 18 * w2 + 32 * w3 - 15 * w4,
          w - 4.5 * w2 + 6 * w3 - 2.5 * w4,
          1.5 * w2 - 4 * w3 + 2.5 * w4,
          -12 * w2 + 28 * w3 - 15 * w4,
          30 * w2 - 60 * w3 + 30 * w4,
        ];
  return AutoMovieEngineSolidVector.sum(
    AutoMovieEngineSolidVector.scale(c.A, h[0]!),
    AutoMovieEngineSolidVector.scale(c.a1, h[1]! * c.l),
    AutoMovieEngineSolidVector.scale(c.a2, h[2]! * c.l * c.l),
    AutoMovieEngineSolidVector.scale(c.c2, h[3]! * c.l * c.l),
    AutoMovieEngineSolidVector.scale(c.c1, h[4]! * c.l),
    AutoMovieEngineSolidVector.scale(c.C, h[5]!),
  );
}

/**
 * First and second derivatives of a chain at its end along its station,
 * outward and by arc length: from its jet where it carries one, otherwise
 * from one-sided differences into the chain.
 */
function station(
  chain: IAutoMovieLoftChain,
  end: number,
  u: number,
  outward: number,
  p0: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieHumanBodyStrip.IAcross, IAutoMovieGeometryError, null> {
  if (AutoMovieEngineLoftJet.carries(chain)) {
    const j = AutoMovieEngineLoftJet.at(chain, end, u);
    if (!j.success) return j;
    return {
      success: true,
      value: humanBodyStripArc(
        AutoMovieEngineSolidVector.scale(j.value.s, outward),
        j.value.ss,
      ),
    };
  }
  const one = humanBodyStripSurface(
    chain,
    end - outward * HumanBodyStripH,
    u,
  );
  if (!one.success) return one;
  const two = humanBodyStripSurface(
    chain,
    end - 2 * outward * HumanBodyStripH,
    u,
  );
  if (!two.success) return two;
  const p1 = one.value;
  const p2 = two.value;
  const value = humanBodyStripArc(
    AutoMovieEngineSolidVector.scale(
      AutoMovieEngineSolidVector.sum(
        AutoMovieEngineSolidVector.scale(p0, 3),
        AutoMovieEngineSolidVector.scale(p1, -4),
        p2,
      ),
      1 / (2 * HumanBodyStripH),
    ),
    AutoMovieEngineSolidVector.scale(
      AutoMovieEngineSolidVector.sum(
        p0,
        AutoMovieEngineSolidVector.scale(p1, -2),
        p2,
      ),
      1 / (HumanBodyStripH * HumanBodyStripH),
    ),
  );
  return { success: true, value };
}
