import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadEarFrame,
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadMassPartSideAt } from "../head-mass-part/humanHeadMassPartSideAt";
import type { prepareHumanAuricleCuts } from "./prepareHumanAuricleCuts";

/** Fit the rim plane to the actual scalp at superaurale and tragal level. */
export function prepareHumanAuricleSeat(
  f: IAutoMovieHumanHeadEarFrame.IFrame,
  plan: IAutoMovieHumanHeadLayout,
  mass: IAutoMovieViewPart,
  cuts: ReturnType<typeof prepareHumanAuricleCuts>,
  count: number,
) {
  const { major, minor, u, v, anterior } = cuts;
  const { sign, plateThickness, conchaDepth } = f;
  const [tx, ty] = plan.landmarks.tragion;
  const lean = Math.atan2(-f.a[0], f.a[1]);
  const along: AutoMovieVector3Tuple = [-Math.sin(lean), Math.cos(lean), 0];
  const across: AutoMovieVector3Tuple = [-along[1], along[0], 0];
  const vertical = major * along[1];
  const lateral = minor * across[1];
  const extent = Math.hypot(vertical, lateral);
  const centreY = f.top - extent;
  const y = centreY + u * along[1] + v * across[1];
  const x = tx + (y - ty) * along[0] / along[1] - anterior / across[0];
  function scalp(a: number, b: number): AutoMovieVector3Tuple {
    return humanHeadMassPartSideAt(
      mass,
      y + a * along[1] + b * across[1],
      x + a * along[0] + b * across[0],
      sign,
    );
  }
  const seat = scalp(0, 0);
  const base = seat[2] * sign + plateThickness;
  // Maximize the posterior coordinate on the ellipse at this world height.
  function rim(height: number, protrusion: number): AutoMovieVector3Tuple {
    if (!(Math.abs(height) <= 1))
      throw new Error("The tragus lies outside the auricle");
    const arc = Math.sqrt(1 - height * height);
    const a = major * (vertical * height - lateral * arc) / extent - u;
    const b = minor * (lateral * height + vertical * arc) / extent - v;
    const cut = cuts.at(Math.atan2(b, a));
    const roll = cut.height(cut.crest) - plateThickness / 2;
    return [a, b, scalp(a, b)[2] * sign + protrusion - base - roll];
  }
  // ESTIMATE: transfer the p1/p2 ratio of Cho's adult female CT sample.
  const [su, sv, sz] = rim(1, f.protrusion * (8.3 / 17.3));
  const [tu, tv, tz] = rim((ty - centreY) / extent, f.protrusion);
  const det = su * tv - sv * tu;
  if (!Number.isFinite(det) || det === 0)
    throw new Error("The auricular stand-off datums are collinear");
  const slopeU = (sz * tv - sv * tz) / det;
  const slopeV = (su * tz - sz * tu) / det;
  const changeU = (tv - sv) / det;
  const changeV = (su - tu) / det;
  const root = Math.min(f.conchaLength, f.conchaBreadth) / 2;
  const outline: [number, number][] = [];
  let lift = 0;
  const rays = Array.from({ length: count }, (_, column) => {
    const cut = cuts.at(-sign * (column - 1) * 2 * Math.PI / count);
    const start = scalp(root * cut.x, root * cut.y);
    const origin = mass.axis.at(start[1]).origin;
    outline.push([start[1], Math.atan2(start[2] - origin[2], start[0] - origin[0])]);
    // Two rim observations leave one free plane offset. Reserve a sheet's
    // thickness behind the back fold without moving either observation.
    const a = cut.crest * cut.x;
    const b = cut.crest * cut.y;
    const need = scalp(a, b)[2] * sign + 2 * plateThickness - conchaDepth -
      base - slopeU * a - slopeV * b;
    const rate = 1 - changeU * a - changeV * b;
    if (need > 0 && rate > 0) lift = Math.max(lift, need / rate);
    return { cut, start: sign * start[2] };
  });
  return {
    x, y, root, seat, along, across, outline, rays,
    floor: base + lift,
    slopeU: slopeU - lift * changeU,
    slopeV: slopeV - lift * changeV,
  };
}
