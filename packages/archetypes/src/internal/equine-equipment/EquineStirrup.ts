import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { IQuadrupedBarrelSection } from "../quadruped-anatomy/IQuadrupedBarrelSection";
import type { IQuadrupedBarrelWrap } from "../quadruped-anatomy/IQuadrupedBarrelWrap";
import { cornerQuadrupedBarrel } from "../quadruped-anatomy/cornerQuadrupedBarrel";
import { grownQuadrupedBarrel } from "../quadruped-anatomy/grownQuadrupedBarrel";
import { tangentQuadrupedBarrel } from "../quadruped-anatomy/tangentQuadrupedBarrel";
import { wrapQuadrupedBarrel } from "../quadruped-anatomy/wrapQuadrupedBarrel";

import type { IEquineStirrupProps } from "./IEquineStirrupProps";
import type { IEquineStirrupSection } from "./IEquineStirrupSection";

/**
 * Lay the physical tread, arch, eye and leather of one conventional stirrup.
 * WO2007052127A1, figures 1 and 2, shows the tread at the bases of the arch and
 * opening 301 for the leather above the foot. AJ Tack's Fillis iron gives the
 * overall height and eye width
 * (ajtack.com/products/aj-tack-stainless-steel-fillis-stirrup-irons). An
 * elliptical arch and round stock approximate the outline and thickness. The
 * arch's side stock fits inside the base's rim outside the full clear tread.
 * The leather's two runs pass outside the barrel and close around the eye's
 * lower rail. The authored drop places the tread, including the iron.
 *
 * The iron hangs on its leather. The `<side>StirrupSwing` hinge, where the
 * leather leaves the barrel, swings its free run, the iron and its tread out
 * from the barrel, as a rider's leg pushes them; the `<side>StirrupLevel`
 * hinge at the eye follows it back, so the iron and its tread hang plumb. At
 * rest both hang as laid, against the barrel.
 * Parameter builder: The equid being built, with the saddle tree already laid.
 * Parameter props: The placed tread, the saddle edge and the torso section.
 */
export function EquineStirrup(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  props: IEquineStirrupProps,
): void {
  const {
    side,
    tread,
    width,
    drop,
    leathers,
    saddle,
    barrel,
    color,
  }: IEquineStirrupProps = props;
  const prefix: string = `stirrup-${side}`;
  const sign: number = side === "left" ? 1 : -1;
  const eye: number = FILLIS.eye / 2 + STEEL_RADIUS;
  const above: number = FILLIS.height - TREAD.thickness - STEEL_RADIUS;
  const lower: number = above - 2 * (STEEL_RADIUS + LEATHER_RADIUS);
  const half: number = width / 2 + STEEL_RADIUS;
  const branchRadius: number = STEEL_RADIUS / 2;
  function point(x: number, y: number, z: number = 0): IAutoMovieVector3 {
    return AutoMovieEngineVector3.create(tread.x + x, tread.y + y, tread.z + z);
  }
  const metal: AutoMovieArchetypeBuilder.IOptions = {
    color: "#b9bcc0",
    share: 0,
  };
  const round: AutoMovieArchetypeBuilder.IOptions & { round: true } = {
    ...metal,
    round: true,
  };
  // The iron hangs plumb from its eye, and the leather's free run swings with
  // the iron from where it leaves the barrel; the bar stays on the saddle.
  const plumb: string[] = [];
  function iron(id: string): string {
    plumb.push(id);
    return id;
  }

  builder.box(
    iron(prefix),
    AutoMovieEngineVector3.create(width, TREAD.thickness, TREAD.depth),
    point(0, -TREAD.thickness / 2),
    metal,
  );
  builder.box(
    iron(`${prefix}-base`),
    AutoMovieEngineVector3.create(2 * half, TREAD.thickness / 2, TREAD.depth),
    point(0, (-3 * TREAD.thickness) / 4),
    metal,
  );

  // Fit each branch's half-stock in the single-radius rim. Moving its axis
  // inward by the radius reduction preserves the opening at the tread.
  const from: number = STEEL_RADIUS;
  const run: number = half - eye;
  const rise: number = lower - from;
  const segments: number = Math.ceil(
    Math.PI / 2 / (2 * Math.acos(1 - STEEL_RADIUS / Math.max(run, rise))),
  );
  for (const end of [-1, 1]) {
    function branch(x: number, y: number): IAutoMovieVector3 {
      return point(end * (x - branchRadius), y);
    }
    let previous: IAutoMovieVector3 = branch(half, from);
    builder.rod(
      iron(`${prefix}-foot-${end}`),
      branchRadius,
      branch(half, -STEEL_RADIUS),
      previous,
      round,
    );
    for (let index: number = 1; index <= segments; ++index) {
      const angle: number = (index * Math.PI) / (2 * segments);
      const next: IAutoMovieVector3 = branch(
        eye + run * Math.cos(angle),
        from + rise * Math.sin(angle),
      );
      builder.rod(
        iron(`${prefix}-arch-${end}-${index}`),
        branchRadius,
        previous,
        next,
        round,
      );
      previous = next;
    }
    builder.rod(
      iron(`${prefix}-eye-${end}`),
      STEEL_RADIUS,
      point(end * eye, lower),
      point(end * eye, above),
      round,
    );
  }
  builder.rod(
    iron(`${prefix}-bearing`),
    STEEL_RADIUS,
    point(-eye, lower),
    point(eye, lower),
    round,
  );
  builder.rod(
    iron(`${prefix}-crown`),
    STEEL_RADIUS,
    point(-eye, above),
    point(eye, above),
    round,
  );

  const wrap: number = STEEL_RADIUS + LEATHER_RADIUS;
  const axis: number = barrel.from.y;
  const leather: AutoMovieArchetypeBuilder.IOptions & { round: true } = {
    color,
    share: 0,
    round: true,
  };
  const route: readonly IEquineStirrupSection[] = outside({
    start: { x: saddle.x, y: saddle.y - axis },
    end: { x: Math.abs(tread.x), y: tread.y + lower - axis },
    section: barrel.section,
  });
  function placed(section: IEquineStirrupSection, offset: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.create(
      sign * section.x,
      axis + section.y,
      tread.z + offset,
    );
  }
  builder.rod(
    `${prefix}-bar`,
    STEEL_RADIUS,
    placed(route[0]!, -wrap),
    placed(route[0]!, wrap),
    round,
  );
  // The run below the leather's last touch of the barrel hangs free, a span
  // from that touch to the eye's lower rail that swings and stretches with the
  // iron; the runs wrapped on the barrel above it stay.
  const free: number = route.length - 1;
  function leatherRun(end: number, index: number): string {
    return end === -1 && index === 1
      ? `leather-${side}`
      : `leather-${side}-${end}-${index}`;
  }
  for (const end of [-1, 1])
    for (let index: number = 1; index < route.length; ++index) {
      const from: IAutoMovieVector3 = placed(route[index - 1]!, end * wrap);
      const to: IAutoMovieVector3 = placed(route[index]!, end * wrap);
      if (index === free)
        builder.span(
          leatherRun(end, index),
          builder.anchor(index === 1 ? `${prefix}-bar` : leatherRun(end, index - 1), from),
          builder.anchor(`${prefix}-bearing`, to),
          LEATHER_RADIUS,
          leather,
        );
      else builder.rod(leatherRun(end, index), LEATHER_RADIUS, from, to, leather);
    }

  // The two hanging runs meet on the underside of the round lower eye rail.
  const under: readonly IEquineStirrupSection[] = tangents(wrap, Math.PI, 2 * Math.PI);
  function turn(section: IEquineStirrupSection): IAutoMovieVector3 {
    return point(0, lower + section.y, section.x);
  }
  for (let index: number = 1; index < under.length; ++index)
    builder.rod(
      iron(`leather-${side}-turn-${index}`),
      LEATHER_RADIUS,
      turn(under[index - 1]!),
      turn(under[index]!),
      leather,
    );

  // The leather's free run swings out about the fore-and-aft line where it
  // leaves the barrel (the bar itself when it never touches it). The hinge's
  // +Y is its axis, so a positive swing carries the iron away from the barrel.
  const swing: AutoMovieArchetypeEquine.Affordance = `${side}StirrupSwing`;
  const level: AutoMovieArchetypeEquine.Affordance = `${side}StirrupLevel`;
  builder.affordance({
    id: swing,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      placed(route[free - 1]!, 0),
      AutoMovieEngineVector3.create(0, 0, sign),
      AutoMovieEngineVector3.create(sign, 0, 0),
    ),
    extent: null,
    travel: HANG,
  });
  // The leather lengthens or shortens along its free run within the leathers'
  // range, carrying the iron down or up; at rest it keeps the drawn drop.
  const length: AutoMovieArchetypeEquine.Affordance = `${side}StirrupLeather`;
  const top: IAutoMovieVector3 = placed(route[free - 1]!, 0);
  builder.affordance({
    id: length,
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      top,
      AutoMovieEngineVector3.create(0, 0, sign),
      AutoMovieEngineVector3.subtract(point(0, lower), top),
    ),
    extent: null,
    // An authored drop outside the read leathers widens their range to it.
    travel: Math.max(leathers[1], drop) - drop,
    ...(drop > leathers[0] ? { reverse: drop - leathers[0] } : {}),
    rides: swing,
  });
  // The iron hangs plumb from its eye as the leather swings: it turns back
  // about the eye's fore-and-aft line as far as the leather swings out.
  builder.affordance({
    id: level,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      point(0, lower),
      AutoMovieEngineVector3.create(0, 0, sign),
      AutoMovieEngineVector3.create(sign, 0, 0),
    ),
    extent: null,
    travel: HANG,
    reverse: HANG,
    parts: plumb,
    rides: length,
    follows: { type: "ratio", id: swing, ratio: -1 },
  });
  builder.affordance({
    id: `${side}Stirrup`,
    kind: "stirrup",
    materialPart: prefix,
    frame: AutoMovieArchetypeFrame.upright(tread),
    extent: null,
    width,
    depth: TREAD.depth,
    length: drop,
    rides: level,
  });
}

/**
 * The existing rectangular tread's depth and thickness, in metres.
 */
const TREAD = { depth: 0.05, thickness: 0.01 };

/**
 * One coarse round stock section with the thickness of the existing tread.
 */
const STEEL_RADIUS: number = TREAD.thickness / 2;

/**
 * How far a ridden foot may carry its iron out from the barrel, degrees of the
 * leather's swing about where it leaves it: an authored, provisional bound,
 * not a read figure, far beyond the swing a stock rider's foot needs.
 */
const HANG: number = 35;

/**
 * The existing coarse leather's round radius, metres.
 */
const LEATHER_RADIUS: number = 0.008;

/**
 * Traditional Fillis overall height and clear eye width, from AJ Tack.
 */
const FILLIS = {
  height: 4.5 * AutoMovieArchetypeUnits.INCH,
  eye: 1.25 * AutoMovieArchetypeUnits.INCH,
};

/**
 * An exterior strap route from the saddle bar to the lower eye rail, its
 * centreline on the barrel oval's parallel curve one leather radius out.
 *
 * Scaling each axis by its semi-axis maps an ellipse to the unit circle and
 * keeps tangency, so the circle's tangents from each end give the parametric
 * guesses that `tangentQuadrupedBarrel` refines onto the parallel curve, which
 * is no ellipse. The route wraps clockwise from the saddle down the flank: a
 * start tangent at or before the end's leaves the one straight run. Otherwise
 * the corners are where tangents of the parallel curve meet, so every run
 * touches it and none comes nearer the barrel.
 */
function outside(props: IOutsideProps): readonly IEquineStirrupSection[] {
  const { start, end, section } = props;
  const grown: IQuadrupedBarrelSection = grownQuadrupedBarrel(
    section,
    LEATHER_RADIUS,
  );
  function guess(point: IEquineStirrupSection, side: number): number {
    const x: number = point.x / grown.halfWidth;
    const y: number = point.y / grown.halfDepth;
    return Math.atan2(y, x) + side * Math.acos(1 / Math.hypot(x, y));
  }
  function touch(point: IEquineStirrupSection, side: number): number {
    return tangentQuadrupedBarrel(
      section,
      { across: point.x, along: point.y },
      LEATHER_RADIUS,
      guess(point, side),
    );
  }
  const first: number = touch(start, -1);
  const last: number = touch(end, 1);
  // A zero angular interval leaves the one common tangent between the ends.
  if (first <= last) return [start, end];
  // Each corner overhangs the parallel curve by at most the leather radius: its normal turns at most `ratio` times as fast as the parametric angle, about the largest radius of curvature `rho`.
  const a: number = section.halfWidth;
  const b: number = section.halfDepth;
  const ratio: number = Math.max(a / b, b / a);
  const rho: number = Math.max((a * a) / b, (b * b) / a) + LEATHER_RADIUS;
  const segments: number = Math.ceil(
    ((first - last) * ratio) / (2 * Math.acos(rho / (rho + LEATHER_RADIUS))),
  );
  const step: number = (last - first) / segments;
  function at(point: IQuadrupedBarrelWrap): IEquineStirrupSection {
    return { x: point.across, y: point.along };
  }
  const points: IEquineStirrupSection[] = [
    start,
    at(wrapQuadrupedBarrel(section, first, LEATHER_RADIUS)),
  ];
  for (let index: number = 0; index < segments; ++index)
    points.push(
      at(
        cornerQuadrupedBarrel(
          section,
          first + index * step,
          first + (index + 1) * step,
          LEATHER_RADIUS,
        ),
      ),
    );
  points.push(at(wrapQuadrupedBarrel(section, last, LEATHER_RADIUS)), end);
  return points;
}

/**
 * Outer tangent polygon for a circular span. Every straight segment stays
 * outside the circle; each corner overhang is at most the leather radius.
 */
function tangents(radius: number, from: number, to: number): IEquineStirrupSection[] {
  const segments: number = Math.ceil(
    Math.abs(to - from) / (2 * Math.acos(radius / (radius + LEATHER_RADIUS))),
  );
  const points: IEquineStirrupSection[] = [];
  function polar(distance: number, angle: number): IEquineStirrupSection {
    return {
      x: distance * Math.cos(angle),
      y: distance * Math.sin(angle),
    };
  }
  const step: number = (to - from) / segments;
  const corner: number = radius / Math.cos(step / 2);
  points.push(polar(radius, from));
  for (let index: number = 0; index < segments; ++index)
    points.push(polar(corner, from + (index + 0.5) * step));
  points.push(polar(radius, to));
  return points;
}

interface IOutsideProps {
  start: IEquineStirrupSection;
  end: IEquineStirrupSection;
  section: IQuadrupedBarrelSection;
}
