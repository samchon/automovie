import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPeriodicCubic,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
  type IAutoMoviePeriodicCubic,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanEar,
} from "@automovie/interface";

import { HUMAN_EAR_FORM } from "./HUMAN_EAR_FORM";
import type { IHumanEar } from "./IHumanEar";
import type { IHumanEarForm } from "./IHumanEarForm";
import type { IHumanHead } from "./IHumanHead";

/**
 * Shape the auricle of one person's left ear by its length, its breadth and its
 * protrusion. The auricle is a plate that swings out from the head as a door
 * does: its breadth along the head and its protrusion at the tragion are the two
 * sides of that angle, which closes towards the top and the lobe. On the plate the
 * concha is a bowl with an upright wall, and the helix is a tube on the edge.
 */
export function shapeHumanEar(
  { tragion, side }: Pick<IHumanHead, "tragion" | "side">,
  { length, breadth, protrusion, plateThickness, helixWidth, lobuleLength, conchaLength, conchaBreadth, conchaDepth, scaphaWidth, antihelixWidth, attachmentDrop }: IAutoMovieHumanEar,
  form: IHumanEarForm = HUMAN_EAR_FORM,
  outline?: Line,
  knots: number = 0,
  report?: (note: IAutoMovieConstructionDiagnostic) => void,
  precision: number = 1,
): IHumanEar {
  const tolerance = SEEN * precision;
  const lines = (
    { reach, height }: Readonly<Record<keyof ILines, IRing>>,
  ): ILines =>
    ({ reach: prepareRing(reach), height: prepareRing(height) });
  const line = {
    edge: {
      reach: outline ?? prepareRing(form.edge.reach),
      height: prepareRing(form.edge.height),
    },
    rim: lines(form.rim),
    foot: lines(form.foot),
    furrow: lines(form.furrow),
    behind: {
      reach: prepareRing(form.behind.reach),
      depth: prepareRing(form.behind.depth),
    },
  };
  const wide: number = AutoMovieGeometryMath.hypot(breadth, protrusion);
  const [sin, cos]: [number, number] = [protrusion / wide, breadth / wide];
  const lean: number = form.lean * Math.PI / 180;
  const [leaning, upright]: [number, number] = [
    AutoMovieGeometryMath.sin(lean),
    AutoMovieGeometryMath.cos(lean),
  ];
  /** Swing the plate out by the sine and the cosine of its angle to the head. */
  const swing = (
    [back, up, out]: AutoMovieVector3Tuple,
    [away, along]: readonly [number, number],
  ): AutoMovieVector3Tuple => {
    const [behind, left]: [number, number] = [
      back * along - out * away,
      back * away + out * along,
    ];
    return AutoMovieGeometrySolidVector.add(tragion, [
      left,
      up * upright - behind * leaning,
      -up * leaning - behind * upright,
    ]);
  };
  const flat: IHumanEar["flat"] = (point) => swing(point, [sin, cos]);
  const ray = (turn: number): readonly [number, number] =>
    [
      wide / 2 * AutoMovieGeometryMath.sin(2 * Math.PI * turn),
      -length / 2 * AutoMovieGeometryMath.cos(2 * Math.PI * turn),
    ];

  // The outline has the measured length and breadth, whatever its curve is.
  const ends = (
    ring: Line,
    extra: number = 0,
  ): readonly [low: number, high: number, far: number, crown: number] => {
    let low: number = Infinity;
    let high: number = -Infinity;
    let far: number = -Infinity;
    let crown: number = 0;
    const visit = (turn: number): void => {
      const [back, up] = ray(turn);
      const reach = ring(turn);
      const height = reach * up;
      low = Math.min(low, height);
      if (height > high) {
        high = height;
        crown = turn;
      }
      far = Math.max(far, reach * back);
    };
    // Keep the first highest reference ray on ties. Authored
    // knots add only directions that the survey did not see.
    for (let i = 0; i < PLACES; ++i) visit(i / PLACES);
    for (let i = 1; i < extra; ++i) {
      const turn = i / extra;
      if (turn !== Math.round(turn * PLACES) / PLACES) visit(turn);
    }
    return [low, high, far, crown];
  };
  const [low, high, far, crown] = ends(line.edge.reach, outline ? knots : 0);
  const tall: number = length / (high - low);
  const origin: readonly [number, number] = [
    form.middle * wide,
    form.from * length - tall * low,
  ];
  const across: number = (form.breadth * wide - origin[0]) / far;
  // Consecutive reads of an ear follow the rings of one ray. The
  // next direction replaces it, including when a reader runs back.
  const requested = onRay((turn) => {
    const [back, up] = ray(turn);
    const reach = line.edge.reach(turn);
    return [origin[0] + reach * back * across, origin[1] + reach * up * tall];
  });

  // The protrusion is taken at the tragion. Towards both ends the plate turns back to the head, as far as brings its top to its own share of it.
  // When the temporal skull widens above the tragion, allow a bounded outward turn above the tragion (`LOW_TURN`) so the superior helix still
  // clears the skull to its measured top standoff, while keeping the lobule (`point[1] < 0`) non-flaring.
  const turnedBy = (
    point: AutoMovieVector3Tuple,
    share: number,
  ): AutoMovieVector3Tuple => {
    const end: number = Math.min(
      1,
      point[1] / ((point[1] > 0 ? 1 + form.from : form.from) * length),
    );
    const turn: number = point[1] > 0 ? share : Math.max(0, share);
    const away: number = AutoMovieGeometryMath.clamp(
      sin * (1 - turn * end * end),
      0,
      Math.SQRT1_2,
    );
    return swing(point, [away, Math.sqrt(1 - away * away)]);
  };
  const highest: AutoMovieVector3Tuple = [
    ...requested(crown),
    wide * line.edge.height(crown),
  ];
  const beyond = (share: number): number => {
    const [left, up, ahead]: AutoMovieVector3Tuple = turnedBy(highest, share);
    return left - side(up, ahead) - form.top * protrusion;
  };
  const lowBeyond: number = beyond(LOW_TURN);
  const highBeyond = lowBeyond <= 0 ? 0 : beyond(1);
  const turned: number = lowBeyond <= 0
    ? LOW_TURN
    : highBeyond >= 0
      ? 1
      : AutoMovieGeometryMath.bracketedRoot(
          (share) => share === LOW_TURN ? lowBeyond : share === 1 ? highBeyond : beyond(share),
          LOW_TURN,
          1,
          CLOSE * precision,
        );
  const thickness: number = plateThickness ?? form.thickness * wide;

  // The concha has its own measures where they were taken. The intertragic notch is its lowest place.
  const [bottom, top, wall] = ends(line.rim.reach);
  // Normalizing an authored contour must not resize the independent bowl.
  const [baseLow, baseHigh, baseFar] = outline
    ? ends(prepareRing(form.edge.reach))
    : [low, high, far];
  const baseTall: number = length / (baseHigh - baseLow);
  const bowl: number = conchaLength === undefined
    ? baseTall
    : conchaLength / (top - bottom);
  // Cho b–k starts at the porion. Scale the entire bowl from that point.
  // A fixed floor centre would reverse the rim on a narrow concha and put
  // the radial sections of the hollow outside the shell.
  const baseBroad: number = (form.breadth * wide - origin[0]) / baseFar;
  const lateral: number = conchaBreadth === undefined
    ? 1
    : conchaBreadth / (origin[0] + wall * baseBroad);
  const broad: number = baseBroad * lateral;
  const notch: number = lobuleLength === undefined
    ? origin[1] + baseTall * bottom
    : form.from * length + lobuleLength;
  // The floor, foot and crus follow the same transform from the notch
  // to the superior concha. The external helix keeps its own outline.
  const middle: readonly [number, number] = [
    origin[0] * lateral,
    lobuleLength === undefined && conchaLength === undefined
      ? origin[1]
      : notch - bottom * bowl,
  ];
  const inner = onRay((turn) => {
    const [back, up] = ray(turn);
    const reach: number = line.rim.reach(turn);
    return [
      middle[0] + reach * back * broad,
      notch + (reach * up - bottom) * bowl,
    ];
  });
  const deep: number = conchaDepth === undefined
    ? 1
    : conchaDepth / (wide * (line.rim.height(BACK) - line.foot.height(BACK)));
  const sunk = (turn: number, height: number): number => {
    const above: number = line.rim.height(turn);
    return wide * (above + deep * (height - above));
  };
  // The furrow lies between the antihelix and the helix.
  const tube: number = helixWidth ?? form.helix * wide;
  const outer = !outline ? requested : onRay((turn) => {
    const target = requested(turn);
    const rim = inner(turn);
    const [x, y] = ray(turn);
    const dx: number = x * across;
    const dy: number = y * tall;
    const span: number = AutoMovieGeometryMath.hypot(dx, dy);
    const deficit: number = tube + ((rim[0] - target[0]) * dx + (rim[1] - target[1]) * dy) / span;
    if (deficit <= 0) return target;
    return [target[0] + deficit * dx / span, target[1] + deficit * dy / span];
  });
  // ESTIMATE: support the anterior lobe halfway from its attachment
  // to the lowest ray. At that point the transverse gap may contain
  // one plate thickness. Use the actual rim, including a widened helix.
  const lobe: number = (1 + form.root.lobule) / 2;
  const anchor: AutoMovieVector3Tuple = [...outer(lobe), wide * line.edge.height(lobe)];
  const [left, level, depth] = turnedBy(anchor, turned);
  const cheek: number = side(level, depth);
  const excess: number = left - cheek - thickness * cos;
  // Follow the slope of the cheek from tragion through the support.
  // A translation alone leaves the lower rim standing off as the
  // plate turns away. Fit the tilt on the chord to the bottom ray.
  const bottomRay: AutoMovieVector3Tuple = [...outer(0), wide * line.edge.height(0)];
  const [tip, lowLevel] = turnedBy(bottomRay, turned);
  const run = bottomRay[0] - anchor[0];
  const slope = level === tragion[1] ? 0 : (cheek - tragion[0]) / (level - tragion[1]);
  const tilt = Math.max(0, Math.min(excess, tip - left - slope * (lowLevel - level)));
  const place: IHumanEar["place"] = (point) => {
    const placed = turnedBy(point, turned);
    if (excess > 0 && point[1] < 0 && anchor[1] < 0) {
      // Release the correction toward the free posterior edge and
      // toward the tragion, tangent to the unmodified plate at both.
      // The centred cubic has unit derivative at the support and
      // becomes constant outside one and a half chord lengths.
      const along = run > 0 ? (point[0] - anchor[0]) / run : 0;
      const turn = 2 * AutoMovieGeometryUnitStepOperations.smoothstepBetween(-1.5, 1.5, along) - 1;
      const front = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(bottomRay[0], form.breadth * wide, point[0]);
      placed[0] -= (excess + tilt * turn) * front * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, point[1] / anchor[1]);
    }
    return placed;
  };
  const [[own], [end]] = [inner(BACK), outer(BACK)];
  // The conchal rim and inner side of the helix bound the available strip.
  // ESTIMATE: a missing width takes the remaining strip. With two widths
  // the outer slope can start before the helix, even at the same midpoint.
  const span: number = end - own;
  const room: number = span - tube;
  let furrow: number = 1;
  let scapha: number | undefined;
  if (antihelixWidth !== undefined || scaphaWidth !== undefined) {
    const limit: number = span - BESIDE * tube;
    // Keep the stated width first. The centre of the groove has to lie
    // inside the turn of the helix even when there is room at the edge.
    const ridge: number = antihelixWidth ??
      Math.max(0, Math.min(room - scaphaWidth!, limit - scaphaWidth! / 2));
    const groove: number = scaphaWidth ??
      Math.max(0, Math.min(room - ridge, 2 * (limit - ridge)));
    const centre: number = ridge + groove / 2;
    const fit: number = Math.max(
      0,
      Math.min(1, room / (ridge + groove), limit / centre),
    );
    if (fit < 1 || !ridge || !groove) report?.({
      node: "ear", contract: "antihelix and scapha between concha and helix",
      detail: `The ${ridge} mm ridge and ${groove} mm groove fit at scale ${fit} in ${room} mm.`,
    });
    if (fit > 0 && ridge > 0 && groove > 0) {
      furrow = fit * centre / (span * line.furrow.reach(BACK));
      scapha = Math.min(1, fit * groove / 2 / (room - fit * centre));
    }
  }
  const between = (turn: number, share: number): readonly [number, number] => {
    const [[a, b], [c, d]] = [inner(turn), outer(turn)];
    return [a + share * (c - a), b + share * (d - b)];
  };

  /** Height of the furrow. The tail of the helix runs out over the lobule, which has no furrow before its edge. */
  const lowest = (turn: number): number => {
    const [edge, bottom]: readonly [number, number] = [
      line.edge.height(turn),
      line.furrow.height(turn),
    ];
    const share: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (turn - form.tail.turn) / form.tail.ease + 0.5) *
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (form.root.lobule - turn) / form.root.ease + 0.5);
    return wide * (edge + share * (Math.min(edge, bottom) - edge));
  };

  const head: IHumanEar["head"] = (back, up, apply = place) => {
    let out: number = 0;
    // Even an unmodified plate can cross a steep cheek. The plate
    // angle alone gives the first step, then the two placed samples
    // give the slope relative to the actual head.
    let previous: number = 0;
    let prior: number = 0;
    let best: number = 0;
    let least: number = Infinity;
    let bracket: [low: number, high: number] | undefined;
    for (let i: number = 0; i <= ROUNDS; ++i) {
      const [left, height, ahead] = apply([back, up, out]);
      const gap: number = side(height, ahead) - left;
      if (Math.abs(gap) < least) {
        least = Math.abs(gap);
        best = out;
      }
      if (least <= tolerance || i === ROUNDS) break;
      // Keep subsequent secants within the bracket once it exists.
      if (i && (gap < 0) !== (prior < 0)) {
        bracket = [Math.min(out, previous), Math.max(out, previous)];
      } else if (bracket) {
        if (out < previous) bracket[1] = out;
        else bracket[0] = out;
      }
      const step: number = i && gap !== prior ? gap * (previous - out) / (gap - prior) : gap * cos;
      previous = out;
      prior = gap;
      out += step;
      if (bracket && (out <= bracket[0] || out >= bracket[1]))
        out = (bracket[0] + bracket[1]) / 2;
      if (out === previous) break;
    }
    if (least > tolerance) report?.({
      node: "ear", contract: "plate on the head",
      detail: `The closest projection at (${back}, ${up}) mm misses the head by ${least} mm (tolerance ${tolerance} mm).`,
    });
    return best;
  };
  // The crus starts on the rim in front and ends on the floor.
  const [fromBack, fromUp]: readonly [number, number] = inner(form.crus.turn);
  const [toBack, toUp]: readonly [number, number] = [
    middle[0] + form.crus.back * wide * lateral,
    middle[1] + form.crus.up * wide * (bowl / baseTall),
  ];
  const crus: IHumanEar["crus"] = (back, up) => {
    const [x, y]: readonly [number, number] = [
      toBack - fromBack,
      toUp - fromUp,
    ];
    const share: number = Math.min(
      1,
      Math.max(0, ((back - fromBack) * x + (up - fromUp) * y) / (x * x + y * y)),
    );
    const off: number = AutoMovieGeometryMath.hypot(back - fromBack - share * x, up - fromUp - share * y) /
      (form.crus.breadth *
      wide);
    // It sinks into the floor on its way, so it has no end there.
    return deep *
      form.crus.height *
      wide *
      (1 -
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, share)) *
      AutoMovieGeometryMath.exp(-(off * off));
  };
  /** The front edge comes free where the measured attachment ends. */
  const freeAt = (drop: number): number => {
    const above = (turn: number): number => outer(turn)[1] - (form.from +
      1) * length +
      drop;
    // The uppermost authored ray can precede the vertical diameter.
    // Walk its anterior branch only as far as the lobule attachment.
    let start = crown;
    let top = above(start);
    const stop = form.root.lobule;
    const steps = Math.ceil((stop - start) * 2 * PLACES);
    for (let i = 1; i <= steps; ++i) {
      const end = i === steps ? stop : crown + i / (2 * PLACES);
      const bottom = above(end);
      if (top >= 0 && bottom <= 0)
        return AutoMovieGeometryMath.bracketedRoot(
          (turn) => turn === start ? top : turn === end ? bottom : above(turn),
          start,
          end,
          EXACT * precision,
        );
      start = end;
      top = bottom;
    }
    report?.({
      node: "ear", contract: "attachmentDrop",
      detail: `The anterior edge does not reach the requested ${drop} mm drop before the lobule. Kept the profile attachment.`,
    });
    return form.root.helix;
  };
  const free: number = attachmentDrop === undefined
    ? form.root.helix
    : freeAt(attachmentDrop);
  return {
    crus,
    middle: [...middle, sunk(0, form.floor)],
    foot: (turn) => {
      const [back, up] = inner(turn);
      const share: number = line.foot.reach(turn);
      return [middle[0] + share * (back - middle[0]), middle[1] + share * (up - middle[1]), sunk(turn, line.foot.height(turn))];
    },
    rim: (turn) => [...inner(turn), wide * line.rim.height(turn)],
    ...(scapha !== undefined && { scapha }),
    furrow: (turn) => {
      // The furrow ends before the helix, which rises from it.
      const [[a, b], [c, d]] = [inner(turn), outer(turn)];
      const most: number = Math.max(0, 1 - BESIDE * tube / AutoMovieGeometryMath.hypot(c - a, d - b));
      const share: number = Math.min(most, furrow * line.furrow.reach(turn));
      return [a + share * (c - a), b + share * (d - b), lowest(turn)];
    },
    edge: (turn) => [...outer(turn), wide * line.edge.height(turn)],
    ...(outline && { requestedEdge: requested }),
    behind: (turn) => [...between(turn, line.behind.reach(turn)), wide * line.furrow.height(turn) - thickness * line.behind.depth(turn)],
    rooted: (turn) => AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (turn - free) / form.root.ease + 0.5) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (form.root.lobule - turn) / form.root.free + 0.5),
    wide, helix: tube,
    narrow: form.narrow,
    head, place, flat,
  };
}

/** Share one direction within a single prepared plate. */
function onRay(
  read: (turn: number) => readonly [number, number],
): (turn: number) => readonly [number, number] {
  let at: number | undefined;
  let point: readonly [number, number];
  return (turn) => {
    if (!Object.is(turn, at)) {
      point = read(turn);
      at = turn;
    }
    return point;
  };
}

/** A closed line round the ear. */
interface IRing {
  /** Its values at the twelve places of the form. */
  readonly places: readonly number[];
  /** Named places at which the line leaves its curve: the turn, how far and over which part of a turn. */
  readonly swellings?: Readonly<Record<string, { readonly at: number; readonly height: number; readonly wide: number }>>;
}

/** A closed line round the ear as its value at a turn. */
type Line = (turn: number) => number;

/** Where a line lies on the plate, and its height over it. */
interface ILines {
  readonly reach: Line;
  readonly height: Line;
}
/** Turns at which a line's ends are looked for. */
const PLACES: number = 120;
/** Share of a turn to which the end of the attachment is found: ~0.015 mm on a ~150 mm ear perimeter, well below `HUMAN_SKIN_ACCURACY`. */
const EXACT: number = 1e-4;
/** Share of its swing to which the plate is turned back, a hundredth of a millimetre at its top. */
const CLOSE: number = 1e-3;
/** Lower bound on the top turn share, allowing the superior helix to clear a widening temporal skull without flaring the lobule. */
const LOW_TURN: number = -0.5;
/** Rounds in which the skin of the head is found along the way out of the plate. */
const ROUNDS: number = 10;
/** Gap in millimetres at which a plate, also a transformed one, meets the head: a thousandth of the finest cell of the skin. */
const SEEN: number = 1e-3;
/** Way from the edge to the furrow in breadths of the helix, at least. */
const BESIDE: number = 1.6;

/** Turn of the back of the ear, where breadths of its lines are measured. */
const BACK: number = 0.25;

/** Take a closed line of the form as its value at a turn. */
function prepareRing({ places, swellings }: IRing): Line {
  const curve: IAutoMoviePeriodicCubic.IPrepared = AutoMovieGeometryPeriodicCubic.create(
    places,
  );
  const marks = swellings && Object.values(swellings);
  if (!marks?.length) return (turn) => curve.at(2 * Math.PI * turn);
  return (turn) => marks.reduce(
    (sum, { at, height, wide }) => {
      const away: number = turn - at - Math.round(turn - at);
      return sum + height * AutoMovieGeometryMath.exp(-away * away / (wide * wide));
    },
    curve.at(2 * Math.PI * turn),
  );
}
