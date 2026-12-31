import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_MEDIAN_CORNER } from "./HUMAN_MEDIAN_CORNER";
import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanLimbAngles } from "./IHumanLimbAngles";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import type { IHumanStationSpan } from "./IHumanStationSpan";
import { lineHumanStations } from "./lineHumanStations";
import { raiseHumanBust } from "./raiseHumanBust";
import { roundHumanLess } from "./roundHumanLess";
import { roundHumanSection } from "./roundHumanSection";
import { roundHumanTrunkSection } from "./roundHumanTrunkSection";
import { turnHumanSection } from "./turnHumanSection";

/**
 * Own: share of the mean radius over which a skin comes to a wall and leaves it along the limb. It rounds the edge there to
 * a radius of some 80 mm on a thigh of 90 mm that leaves it at 20 degrees, and takes 1.4 mm from one that only touches the wall.
 */
const EASE: number = 0.06;
/** A swelling is nothing beyond this many of its spans: exp(-16) of a height is below a thousandth of a micrometre per millimetre. */
const SPANS: number = 4;
/** Way over which the slopes beside a corner are read, in bones. */
const SLOPE: number = 1e-4;
/** A line without a corner has nothing over it. */
const FLAT: readonly [median: number, beside: number] = [0, 0];
/** Deterministic exp(-x) table on [0, 16] at 1/64 spacing (< 2e-9 relative error). */
const EXP_SCALE: number = 64;
const EXP_MAX: number = SPANS * SPANS;
const EXP_NEG_TABLE: Float64Array = (() => {
  const n: number = EXP_MAX * EXP_SCALE + 1;
  const t: Float64Array = new Float64Array(n);
  const step: number = AutoMovieGeometryMath.exp(-1 / EXP_SCALE);
  t[0] = 1;
  for (let i: number = 1; i < n; ++i) t[i] = t[i - 1]! * step;
  return t;
})();
// Use the very same first-quadrant arguments for opposite radii,
// whether a single point or the entire tape is requested.
const COS_TABLE: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, (_, d) => {
  const degree: number = d <= 180 ? d : 360 - d;
  return degree > 90 ? -HUMAN_TAPE_DIRECTIONS[180 - degree]!.cos : HUMAN_TAPE_DIRECTIONS[degree]!.cos;
});
const SIN_TABLE: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, (_, d) => {
  const degree: number = d % 180;
  const sin: number = HUMAN_TAPE_DIRECTIONS[Math.min(degree, 180 - degree)]!.sin;
  return d > 180 ? -sin : sin;
});
const DEG_COUNT: number = HUMAN_TAPE_DIRECTIONS.length;

function fastExpNeg(x: number): number {
  if (x <= 0) return 1;
  if (x >= EXP_MAX) return 0;
  const s: number = x * EXP_SCALE;
  const k: number = s | 0;
  const r: number = (k - s) / EXP_SCALE;
  return EXP_NEG_TABLE[k]! * (1 + r * (1 + r * (0.5 + r * (1 / 6))));
}

/** A zero at four spans belongs to the sum. Only -1 lies outside the support. */
function angularBell(diff: number, inverse: number): number {
  while (diff > 180) diff -= 360;
  while (diff <= -180) diff += 360;
  const off = diff * inverse;
  return off > SPANS || off < -SPANS ? -1 : fastExpNeg(off * off);
}

/**
 * Skin of a limb: a section round the bones, an ellipse or squarer, that carries the
 * limb's swellings. Behind the bones it can be flatter or deeper than before them.
 *
 * `lineHumanStations` carries the section from station to station. A swelling adds
 * its height along the radius and fades out by Gauss's bell curve in both
 * directions, so its neighbours follow it smoothly. A free end closes round.
 *
 * @param radii Mean radius of the ellipse at each station, in millimetres.
 * @param heights Height of each swelling of the form, in millimetres.
 * @param mound The breasts, one on each side.
 */
export function shapeHumanLimb(
  { stations, swellings, hip, shoulder: ridge, reach: { round = [], even, wall } }: IHumanLimbForm, radii: readonly number[],
  heights: Readonly<Record<string, number>>, mound?: IHumanMound,
  preparedLifts?: shapeHumanLimb.ILifts,
): shapeHumanLimb.ISkin {
  const span: IHumanStationSpan = { place: NaN, from: 0, low: 0, high: 0, way: 0, near: 0, far: 0 };
  /** Runs through the stations that have a value of their own. */
  const line = (
    value: (station: IHumanLimbForm.IStation, radius: number) => number | null, on?: IHumanLimbForm.IStation["corner"] | "shoulder", leans?: boolean,
  ): (place: number) => number => {
    const [places, values]: [number[], number[]] = [[], []];
    let corner: number | undefined;
    let shoulder: number | undefined;
    let acromion: number | undefined;
    let through: number | undefined;
    let lean: readonly [number, number] | undefined;
    stations.forEach((station, i) => {
      const own: number | null = value(station, radii[i]!);
      if (own === null) return;
      if (on && on !== "shoulder" && station.corner === on) corner = places.length;
      if ((leans || on === "shoulder") && station.corner === "front" && station.beside !== undefined)
        shoulder = places.length;
      if (leans && lineHumanStations.isAcromion(station)) acromion = places.length;
      if (leans && station.through) through = places.length;
      if (leans && station.lean !== undefined)
        lean = [places.length, station.lean];
      places.push(station.place);
      values.push(own);
    });
    // A fitting round usually asks only for the values at measured knots.
    // The natural spline and its limited tangents matter between them.
    if (!even) {
      let curve: ((place: number) => number) | undefined;
      return (place: number): number => {
        if (curve === undefined) {
          const knot: number = places.indexOf(place);
          if (knot >= 0) return values[knot]!;
          curve = lineHumanStations(places, values, corner, lean, shoulder, acromion, through, span);
        }
        return curve(place);
      };
    }
    // The same line in the mirror of its first point, which it therefore passes without a slope.
    // Mirror only the lower span. Mirroring the neck would feed its trial
    // breadths back into the abdomen through the other end of the spline.
    const split = shoulder ?? corner;
    const [first, ...rest]: number[] = split === undefined
      ? places
      : places.slice(0, split + 1);
    return lineHumanStations(
      [...rest.map((place) => 2 * first! - place).reverse(), ...places],
      [...values.slice(1, rest.length + 1).reverse(), ...values],
      corner === undefined ? undefined : corner + rest.length,
      lean && [lean[0] + rest.length, lean[1]],
      shoulder === undefined ? undefined : shoulder + rest.length,
      acromion === undefined ? undefined : acromion + rest.length,
      through === undefined ? undefined : through + rest.length,
      span,
    );
  };
  // Each side runs as a line of its own from the bone. Lines of the breadth and of the middle would both be level at the narrowest
  // station, and the outer side of a shoulder with them, wherever it falls there.
  const sideLine = (way: number) => line(
    ({ ratio, alone, side }, radius) => (alone && alone !== "side"
      ? null
      : (2 / (1 + ratio) + way * side) * radius),
    undefined,
    true,
  );
  // On an unshifted centreline both sides have the same knots,
  // values and tangent constraints, even at the shoulder.
  const inner = sideLine(1);
  const outer = stations.every(({ side }) => side === 0) ? inner : sideLine(-1);
  const breadth = (place: number): number => inner === outer
    ? inner(place)
    : (inner(place) + outer(place)) / 2;
  const taper = ridge && shoulderTaper(stations, breadth);
  const before = (
    { front, ratio, alone, median }: IHumanLimbForm.IStation,
    radius: number,
  ): number | null =>
    ((alone && alone !== "front") || median?.front === null
      ? null
      : (front + 2 * ratio / (1 + ratio)) * radius);
  const square: (place: number) => number = line((station) => (station.alone
    ? null
    : station.square));
  // The quarters meet on the axes, where neither of the two shows.
  const squareAhead: (place: number) => number = stations.some(
    (station) => station.squareAhead !== undefined && station.squareAhead !== station.square,
  ) ? line((station) => (station.alone ? null : (station.squareAhead ?? station.square))) : square;
  // The front and the back run as lines of their own from the bone, so neither follows the other nor the middle between them.
  const ahead: (place: number) => number = line(before, "front");
  // The section middle stays C1-smooth across the notch bend so `overFront` cancels the corner at every direction, not only on the median.
  const front: (place: number) => number = line((station, radius) => {
    if (station.median?.middle !== undefined) return station.median.middle;
    if (station.alone) return null;
    if (station.median?.front === null)
      return ahead(station.place) - 2 * radius * station.ratio / (1 + station.ratio);
    return station.front * radius;
  }, "shoulder");
  const behind: (place: number) => number = line((station, radius) =>
    (station.alone === "side" || station.median?.behind === null ? null : (station.behind ?? 2 * station.ratio / (1 + station.ratio) - station.front) * radius), "behind");
  /** What lies over the corner of a line on the median and beside it, where a parabola leads from one slope to the other. */
  const over = (
    corner: NonNullable<IHumanLimbForm.IStation["corner"]>, read: (
      place: number,
    ) => number,
  ): (place: number) => readonly [median: number, beside: number] => {
    const at: number | undefined = stations.find(
      (station) => station.corner === corner,
    )?.place;
    if (at === undefined) return () => FLAT;
    const turn: number = (read(at + SLOPE) - 2 * read(at) +
      read(at - SLOPE)) /
      SLOPE;
    // Outside the wider arc both corrections vanish. Retain the
    // signed zero of the slope for the section comparison.
    const flat = [turn * 0, turn * 0] as const;
    const fill = (apart: number, way: number): number => {
      const left: number = Math.max(0, way - apart);
      return turn * left * left / (4 * way);
    };
    return (place) => {
      const apart = Math.abs(place - at);
      return apart >= HUMAN_MEDIAN_CORNER.way
        ? flat
        : [fill(apart, HUMAN_MEDIAN_CORNER.least), fill(apart, HUMAN_MEDIAN_CORNER.way)];
    };
  };
  const [overFront, overBehind]: ReturnType<typeof over>[] = [
    over("front", ahead),
    over("behind", behind),
  ];
  const { marks, count, columns, axesAt } = preparedLifts ??
    shapeHumanLimb.prepareLifts(swellings, heights);
  // A point and an inverse contact both read the middle just before
  // the radius. Resolve the two side splines and the front only once.
  // A shoulder taper can visit two other breadths without moving this centre.
  let axisPlace: number | undefined;
  let axisWidth: number = 0;
  let axisSide: number = 0;
  let axisFront: number = 0;
  const axes = (place: number): void => {
    if (Object.is(place, axisPlace)) return;
    const inside = inner(place);
    const outside = inner === outer ? inside : outer(place);
    axisWidth = (inside + outside) / 2;
    axisSide = (inside - outside) / 2;
    axisFront = front(place);
    axisPlace = place;
  };
  let cachedPlace: number | undefined;
  let cachedBreadth: number = 0;
  let cachedTaper: number = 0;
  let cachedDepth: number = 0;
  let cachedBehind: number = 0;
  let cachedOverFront: readonly [median: number, beside: number] = FLAT;
  let cachedOverBehind: readonly [median: number, beside: number] = FLAT;
  let cachedSquare: number = 0;
  let cachedSquareAhead: number = 0;
  const outline = hip ? roundHumanTrunkSection : roundHumanSection;
  let cachedRound: ReturnType<typeof roundHumanSection> = outline(0);
  let cachedRoundAhead: ReturnType<typeof roundHumanSection> = cachedRound;
  let lastRoundSquare: number = 0;
  let lastRoundAheadSquare: number = 0;
  let cachedClose: number = 1;
  let cachedCloseFront: number = 1;
  let cachedMoundOff: number = 0;
  let cachedWall: number = 0;
  let cachedCorner: number = 0;
  // A tape can supply its ordered lifts from the same fit. Only a
  // scalar or a first tape needs to expand the marks at this station.
  let activeCount: number = -1;
  const active = new Uint32Array(count);
  const activeDir = new Float64Array(count);
  const activeInvWidth = new Float64Array(count);
  const activeAlongFactor = new Float64Array(count);
  const activate = (place: number): void => {
    let count: number = 0;
    for (let i: number = 0; i < marks.length; ++i) {
      const swelling = marks[i]!;
      const off: number = place - swelling.place;
      if (off < 0) swelling.above ??= swelling.reach.above;
      else swelling.below ??= swelling.reach.below;
      const along: number = off / (off < 0 ? swelling.above! : swelling.below!);
      if (along > SPANS || along < -SPANS) continue;
      const inverse = swelling.inverse;
      const factor = swelling.height * fastExpNeg(along * along);
      active[count] = swelling.first;
      activeDir[count] = swelling.direction;
      activeInvWidth[count] = inverse;
      activeAlongFactor[count] = factor;
      ++count;
      // Paired marks share the same axial Gaussian. Keep the reflected
      // contribution immediately after the original in every angular sum.
      if (swelling.reflection !== undefined) {
        active[count] = swelling.first + 1;
        activeDir[count] = swelling.reflection;
        activeInvWidth[count] = inverse;
        activeAlongFactor[count] = factor;
        ++count;
      }
    }
    activeCount = count;
  };

  // A fixed angular bell multiplies each station's axial height.
  // Record its runs once, testing the exact cutoff even at the two
  // endpoints. A zero at four spans still belongs to the sum.
  const column = (i: number): shapeHumanLimb.IColumn => {
    const key = active[i]!;
    const prior = columns[key];
    if (prior) return prior;
    const spans: number[] = [];
    const values = new Float64Array(DEG_COUNT);
    const angle = activeDir[i]!;
    const inverse = activeInvWidth[i]!;
    let inside = false;
    for (let d = 0; d < DEG_COUNT; ++d) {
      const bell = angularBell(d - angle, inverse);
      const keep = bell !== -1;
      if (keep !== inside) {
        spans.push(d);
        inside = keep;
      }
      if (keep) values[d] = bell;
    }
    if (inside) spans.push(DEG_COUNT);
    const entry = { spans, values };
    columns[key] = entry;
    return entry;
  };
  const tapeLifts = (): shapeHumanLimb.ITerms => {
    const starts = new Uint32Array(DEG_COUNT + 1);
    const changes = new Int32Array(DEG_COUNT + 1);
    for (let i = 0; i < activeCount; ++i) {
      const { spans } = column(i);
      for (let j = 0; j < spans.length; j += 2) {
        ++changes[spans[j]!]!;
        --changes[spans[j + 1]!]!;
      }
    }
    let size = 0;
    let count = 0;
    for (let i = 0; i < DEG_COUNT; ++i) {
      count += changes[i]!;
      size += count;
      starts[i] = size;
    }
    starts[DEG_COUNT] = size;
    const values = new Float64Array(size);
    // Fill backwards from each end to get the original addition
    // order and the starting offsets at the same time.
    for (let i = activeCount - 1; i >= 0; --i) {
      const { spans, values: bell } = columns[active[i]!]!;
      const weight = activeAlongFactor[i]!;
      for (let j = 0; j < spans.length; j += 2)
        for (let d = spans[j]!, end = spans[j + 1]!; d < end; ++d)
          values[--starts[d]!] = weight * bell[d]!;
    }
    return { starts, values };
  };

  // A contact at a new station usually needs only one half of the
  // section. A tape needs both, and a wall always needs the front axis.
  let frontReady = false;
  let backReady = false;
  // A caller may read another station's middle before asking for the
  // other half of this section. Keep the section's own centre.
  let cachedMiddle = 0;
  const prepareFront = (): void => {
    const place = cachedPlace!;
    cachedDepth = ahead(place) - cachedMiddle;
    cachedOverFront = overFront!(place);
    cachedSquareAhead = backReady && squareAhead === square ? cachedSquare : squareAhead(place);
    if (!Object.is(cachedSquareAhead, lastRoundAheadSquare)) {
      lastRoundAheadSquare = cachedSquareAhead;
      cachedRoundAhead = Object.is(lastRoundSquare, cachedSquareAhead) ? cachedRound : outline(cachedSquareAhead);
    }
    frontReady = true;
  };
  const prepareBack = (): void => {
    const place = cachedPlace!;
    cachedBehind = behind(place) + cachedMiddle;
    cachedOverBehind = overBehind!(place);
    cachedSquare = frontReady && squareAhead === square ? cachedSquareAhead : square(place);
    if (!Object.is(cachedSquare, lastRoundSquare)) {
      lastRoundSquare = cachedSquare;
      cachedRound = Object.is(lastRoundAheadSquare, cachedSquare) ? cachedRoundAhead : outline(cachedSquare);
    }
    backReady = true;
  };

  const preparePlace = (place: number, terms?: shapeHumanLimb.ITerms): void => {
    cachedPlace = place;
    axes(place);
    cachedBreadth = axisWidth;
    cachedTaper = taper ? taper(place, cachedBreadth) : 0;
    cachedMiddle = axisFront;
    backReady = false;
    frontReady = false;
    if (wall) prepareFront();
    let close: number = 1;
    let closeFront: number = 1;
    for (let i: number = 0; i < round.length; ++i) {
      const end: IHumanLimbForm.IRound = round[i]!;
      const own: number = closeHumanLimb(end, place);
      close *= own;
      closeFront *= end.front === undefined
        ? own
        : closeHumanLimb({ ...end, power: end.front }, place);
    }
    cachedClose = close;
    cachedCloseFront = closeFront;
    cachedMoundOff = mound ? place - mound.place : 0;
    cachedWall = wall ? wayToWall(wall, place) - axisSide : 0;
    if (terms) activeCount = -1;
    else activate(place);
    // The more of the skin goes past the wall, the rounder the corner at which it turns into it. A skin that only touches the wall stays nearly round.
    if (wall) {
      const mean: number = (cachedBreadth + cachedDepth) / 2;
      cachedCorner = Math.min(HUMAN_WALL_CORNER * mean, Math.max(EASE * mean, radiusAt(0, false, terms) - cachedWall));
    }
  };

  /** Skin at the prepared place before a free end closes it, cut at the wall or whole. */
  const radiusAt = (
    direction: number,
    walled: boolean,
    terms?: shapeHumanLimb.ITerms,
  ): number => {
    let sinTurn: number;
    let cosTurn: number;
    if (direction >= 0 && direction < DEG_COUNT && (direction | 0) === direction) {
      sinTurn = SIN_TABLE[direction]!;
      cosTurn = COS_TABLE[direction]!;
    } else if (direction < 0 && -direction < DEG_COUNT && (direction | 0) === direction) {
      const idx: number = -direction;
      sinTurn = -SIN_TABLE[idx]!;
      cosTurn = COS_TABLE[idx]!;
    } else {
      ({ sin: sinTurn, cos: cosTurn } = turnHumanSection(direction));
    }
    if (sinTurn < 0) {
      if (!backReady) prepareBack();
    } else if (!frontReady) prepareFront();
    let deep: number = sinTurn < 0 ? cachedBehind : cachedDepth;
    const corner = sinTurn < 0 ? cachedOverBehind : cachedOverFront;
    const beside = corner[1];
    if (beside !== 0) {
      const median = corner[0];
      let diff: number = direction - (sinTurn < 0 ? 270 : 90);
      while (diff > 180) diff -= 360;
      while (diff <= -180) diff += 360;
      const aside: number = diff / HUMAN_MEDIAN_CORNER.width;
      deep += beside + (median - beside) * fastExpNeg(aside * aside);
    }
    const along = sinTurn / deep;
    let across = cosTurn / cachedBreadth;
    if (cachedTaper !== 0) {
      // ESTIMATE: the squared cosine of twice the section angle left
      // half the ledge 22.5 degrees off either axis. Cubing that share
      // leaves an eighth, with the same width and tangent at both axes.
      const x = across * across;
      const z = along * along;
      const twice = (x - z) / (x + z);
      const keep = twice * twice;
      across = cosTurn / (cachedBreadth + cachedTaper * (1 - keep * keep * keep));
    }
    let radius: number = (sinTurn < 0 ? cachedRound : cachedRoundAhead)(across, along);
    if (terms) {
      for (
        let i: number = terms.starts[direction]!;
        i < terms.starts[direction +
        1]!;
        ++i
      )
        radius += terms.values[i]!;
    } else if (direction === 90 || direction === 0 || direction === -90 || direction === 180 || direction === 270) {
      // The median guides and callipers follow the same rays through
      // many sections. Their angular factors belong to the fit.
      const bell = axesAt[1 + direction / 90]!;
      for (let i = 0; i < activeCount; ++i) {
        const factor = bell[active[i]!]!;
        if (factor !== -1) radius += activeAlongFactor[i]! * factor;
      }
    } else for (let i: number = 0; i < activeCount; ++i) {
      let diff: number = direction - activeDir[i]!;
      while (diff > 180) diff -= 360;
      while (diff <= -180) diff += 360;
      const roundOff: number = diff * activeInvWidth[i]!;
      if (roundOff > SPANS || roundOff < -SPANS) continue;
      const value: number = activeAlongFactor[i]! * fastExpNeg(roundOff * roundOff);
      radius += value;
    }
    if (mound && cachedMoundOff > -mound.fold && cachedMoundOff < mound.upper)
      radius = raiseHumanBust(radius, mound, direction, cachedMoundOff);
    if (!walled || cosTurn <= 0) return radius;
    return roundHumanLess(radius, cachedWall / cosTurn, cachedCorner);
  };

  const closeAt = (sinTurn: number): number =>
    sinTurn > 0 && cachedCloseFront !== cachedClose
      ? cachedClose + (cachedCloseFront - cachedClose) * sinTurn * sinTurn
      : cachedClose;

  const middle: IHumanLimbSkin["middle"] = (place) => {
    axes(place);
    return [axisSide, axisFront];
  };
  middle.into = (place, out) => {
    axes(place);
    out[0] = axisSide;
    out[1] = axisFront;
  };
  return {
    outline,
    middle,
    sample: (place, terms, previous) => {
      if (!Object.is(place, cachedPlace)) preparePlace(place, terms);
      else if (!terms && activeCount < 0) activate(place);
      if (!frontReady) prepareFront();
      if (!backReady) prepareBack();
      // The spline neighbours, a lean and the wall have all acted by now. A changed middle matters
      // only through the depth behind it and the distance to the wall. The tape reads radii alone.
      const moundActive: boolean = mound !== undefined &&
        cachedMoundOff > -mound.fold && cachedMoundOff < mound.upper;
      const section = [
        place, cachedBreadth, cachedDepth, cachedBehind, ...cachedOverFront, ...cachedOverBehind, cachedTaper,
        cachedSquare, cachedSquareAhead, cachedClose, cachedCloseFront, cachedWall, cachedCorner, wall ? 1 : 0, hip ? 1 : 0,
        ...(moundActive ? [mound!.place, mound!.direction, mound!.height, mound!.half, mound!.fold, mound!.upper, mound!.fullness ?? -1] : []),
      ];
      if (previous?.section && previous.terms === terms && section.length === previous.section.length &&
        section.every((value, i) => Object.is(value, previous.section![i]))) return previous;
      const radii: Float64Array = new Float64Array(HUMAN_TAPE_DIRECTIONS.length);
      const walled: boolean = wall !== undefined;
      const simple: boolean = !walled && !moundActive && cachedTaper === 0 &&
        cachedOverFront[1] === 0 && cachedOverBehind[1] === 0 && cachedCloseFront === cachedClose;
      if (!terms && activeCount) terms = tapeLifts();
      if (simple) {
        // Both halves of a section have the same breadth. The two
        // depths and corner laws may differ between front and back.
        const both: boolean = cachedDepth === cachedBehind && cachedSquare === cachedSquareAhead;
        for (let d: number = 0; d <= 90; ++d) {
          const x: number = COS_TABLE[d]! / cachedBreadth;
          const y: number = SIN_TABLE[d]!;
          const r: number = cachedRoundAhead(x, y / cachedDepth);
          radii[180 - d] = r;
          radii[d] = r;
          if (d > 0) {
            const back: number = both ? r : cachedRound(x, y / cachedBehind);
            radii[180 + d] = back;
            radii[360 - d] = back;
          }
        }
        if (terms) {
          const starts: Uint32Array = terms.starts;
          for (let d: number = 0; d < radii.length; ++d) {
            let r: number = radii[d]!;
            for (let k: number = starts[d]!, end: number = starts[d + 1]!; k < end; ++k)
              r += terms.values[k]!;
            radii[d] = r * cachedClose;
          }
        } else if (cachedClose !== 1) {
          for (let d: number = 0; d < radii.length; ++d)
            radii[d] = radii[d]! * cachedClose;
        }
      } else {
        for (let i: number = 0; i < radii.length; ++i)
          radii[i] = radiusAt(i, walled, terms) * closeAt(SIN_TABLE[i]!);
      }
      if (wall && cachedClose === 1 && cachedCloseFront === 1) {
        const mean = (cachedBreadth + cachedDepth) / 2;
        // At either width limit the smoothing span follows the mean
        // radius. Between the limits it follows the central overlap.
        const limit = cachedCorner === EASE * mean ? EASE
          : cachedCorner === HUMAN_WALL_CORNER * mean ? HUMAN_WALL_CORNER : undefined;
        return { section, radii, terms, wall: { distance: cachedWall, width: cachedCorner, limit } };
      }
      return { section, radii, terms };
    },
    radius: (place, direction) => {
      if (!Object.is(place, cachedPlace)) preparePlace(place);
      else if (activeCount < 0) activate(place);
      const close: number = cachedCloseFront === cachedClose
        ? cachedClose
        : closeAt(
            Number.isInteger(direction) && direction >= 0 && direction < HUMAN_TAPE_DIRECTIONS.length
              ? HUMAN_TAPE_DIRECTIONS[direction]!.sin
              : turnHumanSection(direction).sin,
          );
      return radiusAt(direction, wall !== undefined) * close;
    },
    radiusUnwalled: (place, direction) => {
      if (!Object.is(place, cachedPlace)) preparePlace(place);
      else if (activeCount < 0) activate(place);
      const close: number = cachedCloseFront === cachedClose
        ? cachedClose
        : closeAt(
            Number.isInteger(direction) && direction >= 0 && direction < HUMAN_TAPE_DIRECTIONS.length
              ? HUMAN_TAPE_DIRECTIONS[direction]!.sin
              : turnHumanSection(direction).sin,
          );
      return radiusAt(direction, false) * close;
    },
  };
}

export namespace shapeHumanLimb {
  /** A muscle whose contribution a bare rib calliper deducts. */
  export type ILift = readonly [
    profile: Pick<IHumanLimbForm.ISwelling, "place" | "direction" | "above" | "below" | "width">,
    height: number,
  ];

  interface IMark {
    readonly place: number;
    /** A section on one side of the mark reads only the spread on that side. */
    readonly reach: Pick<IHumanLimbForm.ISwelling, "above" | "below">;
    above?: number;
    below?: number;
    readonly direction: number;
    readonly inverse: number;
    readonly height: number;
    readonly reflection: number | undefined;
    /** Index of the bearing, followed by its reflection when paired. */
    readonly first: number;
  }

  /** Support on the full tape. A bell that wraps across zero has two runs. */
  export interface IColumn {
    readonly spans: readonly number[];
    readonly values: Float64Array;
  }

  /** Fixed profiles and their angular bells for the trials of a single fit. */
  export interface ILifts {
    readonly marks: readonly IMark[];
    /** Angular factors on -90, 0, 90, 180 and 270 degrees, in drawing order. */
    readonly axesAt: readonly (readonly number[])[];
    readonly ribs: readonly ILift[];
    /** Bearings, counting a reflected peak separately. */
    readonly count: number;
    /** Only a full tape needs all the angles of an active mark. */
    readonly columns: (IColumn | undefined)[];
  }

  /** Bind the Gaussian widths and both bearings once for all rounds of one fit. */
  export function prepareLifts(
    swellings: IHumanLimbForm["swellings"],
    heights: Readonly<Record<string, number>>,
    angles?: IHumanLimbAngles,
  ): ILifts {
    const marks: IMark[] = [];
    const ribs: ILift[] = [];
    let count = 0;
    for (const [name, swelling] of Object.entries(swellings)) {
      const height: number = heights[name]!;
      const { place, direction, width } = swelling;
      const reflection = swelling.paired ? 180 - direction : undefined;
      marks.push({ place, direction, reach: swelling, inverse: 1 / width, height, reflection, first: count });
      count += reflection === undefined ? 1 : 2;
      // A rib deduction keeps the separate tails in drawing order,
      // even when both peaks share a bell on the axial line.
      if (height === 0 || !swelling.besideRibs) continue;
      ribs.push([swelling, height]);
      if (reflection !== undefined)
        ribs.push([{ ...swelling, direction: reflection }, height]);
    }
    // The tape changes heights and rib deductions. Only the angular
    // bells survive a refit on the very same ordered marks.
    const shared = angles?.swellings === swellings ? angles : undefined;
    const columns = shared?.columns ?? [];
    if (shared?.axesAt) return { marks, ribs, count, columns, axesAt: shared.axesAt };
    // Subtract before wrapping. Rear bearings -90 and 270 can give
    // different low bits when the mark's direction is fractional.
    const axesAt = [-90, 0, 90, 180, 270].map((angle) => {
      const row: number[] = [];
      for (const mark of marks) {
        row.push(angularBell(angle - mark.direction, mark.inverse));
        if (mark.reflection !== undefined)
          row.push(angularBell(angle - mark.reflection, mark.inverse));
      }
      return row;
    });
    if (shared) shared.axesAt = axesAt;
    return { marks, ribs, count, columns, axesAt };
  }

  /** Individual lifts in drawing order. Adding a subtotal would round a different sum. */
  export interface ITerms {
    readonly starts: Uint32Array;
    readonly values: Float64Array;
  }

  /** A reading in a single fit. Its radii and the individual lifts are read only. */
  export interface ISample {
    readonly radii: Float64Array;
    readonly wall?: { readonly distance: number; readonly width: number; readonly limit: number | undefined };
    readonly terms: ITerms | undefined;
    readonly section: readonly number[] | undefined;
  }

  export interface ISkin extends IHumanLimbSkin {
    /** Use the same curve for a trial change of the corners as for the skin. */
    readonly outline: typeof roundHumanSection;
    /** A tape's radii at whole degrees. Only trials with the same place, marks and heights may share the lifts. */
    sample(place: number, terms?: ITerms, previous?: ISample): ISample;
    /** Radius before any parting wall cuts the inner side. */
    radiusUnwalled(place: number, direction: number): number;
  }
}

/**
 * Where the notch is below the acromion the two stations hold the same
 * width on the side. Carrying that shelf across the chest puts a ledge
 * on both the clavicle and the shoulder blade. Give their diagonals a
 * single turn between the neighbouring sections.
 */
function shoulderTaper(
  stations: IHumanLimbForm["stations"], breadth: (place: number) => number,
): ((place: number, width: number) => number) | undefined {
  const sides = stations.filter((station) => !station.alone || station.alone === "side");
  const joint = sides.findIndex(lineHumanStations.isAcromion);
  if (joint < 2 || joint + 1 >= sides.length || sides[joint - 1]!.corner !== "front") return undefined;
  const notch = sides[joint - 1]!.place;
  const edge = sides[joint]!.place;
  const room = Math.min(notch - sides[joint - 2]!.place, sides[joint + 1]!.place - edge);
  const low = notch - room;
  const high = edge + room;
  const span = high - low;
  return (place, width) => {
    if (place <= low || place >= high) return 0;
    const t = (place - low) / span;
    const rest = 1 - t;
    // Blend two points on the fitted curve. Each moves one for one
    // with the section at its own end, while the other has zero weight
    // and slope there. Their weighted place is exactly the query, so a
    // straight taper passes unchanged and neither reading extrapolates.
    const inset = span * t * rest;
    const mix = t * t / (t * t + rest * rest);
    const lower = breadth(low + inset);
    const upper = breadth(high - inset);
    return lower + mix * (upper - lower) - width;
  };
}

/** Way from the bones to the wall at a place, straight from joint to joint and on beyond the ends. */
function wayToWall(wall: readonly number[], place: number): number {
  const bone: number = Math.min(
    wall.length - 2,
    Math.max(0, Math.floor(place)),
  );
  return wall[bone]! + (wall[bone + 1]! - wall[bone]!) * (place - bone);
}

/** Share of its radius that a limb keeps towards a free end. */
function closeHumanLimb(
  { from, to, power }: IHumanLimbForm.IRound,
  place: number,
): number {
  const way: number = (place - from) / (to - from);
  if (way <= 0) return 1;
  if (way >= 1) return 0;
  if (power === 2) return Math.sqrt(1 - way * way);
  return AutoMovieGeometryMath.pow(
    1 - AutoMovieGeometryMath.pow(way, power),
    1 / power,
  );
}
