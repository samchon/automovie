import { AutoMovieGeometryIllinois, AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_MEDIAN_CORNER } from "./HUMAN_MEDIAN_CORNER";
import { HUMAN_SQUARE_LIMITS } from "./HUMAN_SQUARE_LIMITS";
import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanLimbAngles } from "./IHumanLimbAngles";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbRest } from "./IHumanLimbRest";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { aimHumanBreast } from "./aimHumanBreast";
import { bareHumanRibs } from "./bareHumanRibs";
import { fillHumanBust } from "./fillHumanBust";
import { lineHumanStations } from "./lineHumanStations";
import { moundHumanBreast } from "./moundHumanBreast";
import { pointHumanBust } from "./pointHumanBust";
import { prepareHumanTape } from "./prepareHumanTape";
import { raiseHumanBust } from "./raiseHumanBust";
import { rankHumanLimbFit } from "./rankHumanLimbFit";
import { settleHumanSizes } from "./settleHumanSizes";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { spanHumanAnkle } from "./spanHumanAnkle";
import { spanHumanRays } from "./spanHumanRays";
import { spanHumanSkin } from "./spanHumanSkin";
import { stepHumanSection } from "./stepHumanSection";
import { tapeHumanPoints } from "./tapeHumanPoints";
import { tapeHumanSkin } from "./tapeHumanSkin";
import { tightenHumanRib } from "./tightenHumanRib";

/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.01;
/** A breadth and a depth are read with a calliper, to a tenth of a millimetre. */
const CALLIPER: number = 0.1;
/**
 * ESTIMATE: millimetres by which the girth of a person's ribs under the breasts differs from that of the form and their depth from `RIBS`,
 * and squareness by which ribs differ from those of the form. No measure reads them, so they only choose among the chests that have what is
 * measured. Without the depth, nearly flat ribs with breasts that stand 80 to 130 mm before them fill the same tape. The breadth
 * counts by its millimetres only where the tape is too short for the ribs that were asked for. Breasts lie before the ribs and reach
 * hardly past them to the side, so what they add to the breadth counts by its millimetres too. Without it a long tape goes sideways.
 */
const CAGE: { readonly girth: number; readonly depth: number; readonly breadth: number; readonly beside: number; readonly square: number } = {
  girth: 20,
  depth: 10,
  breadth: 3,
  beside: 2,
  square: 0.05,
};
/** Skin that comes forward by this much on a degree, in millimetres, has its foremost point beside the bust point by about a tenth of one. */
const SLANT: number = 0.005;
/** ESTIMATE: a bust point stands at least this far before the skin of the median, in millimetres. */
const BEFORE: number = 2;
/** The half axes of the ribs lie between these shares of the mean radius of the chest. */
const AXIS: readonly [least: number, most: number] = [0.1, 2];
/** Millimetres that stand for a whole squareness where it is found together with lengths: a corner moves by about as many. */
const SQUARED: number = 100;
/** The tape over the bust counts by this length, so that it still agrees where the breadth and the depth are some centimetres off. */
const FIRST: number = 2e-3;
/** ESTIMATE: four fifths of the full depth over the breasts are ribs. That gives the initial cage, its unmeasured back and the depth towards which `CAGE` leans. */
const RIBS: number = 0.8;
/** Steps that the sizes of the chest take together before the other stations take theirs. More would settle it on neighbours that still move. */
const TOGETHER: number = 4;
/** Steps with which the first round looks for the hollow in which the search then rests. */
const ALONE: number = 10;
/** Own choice: depth of the ribs before their breadth from which the first round starts. From 0.4 to 0.5 every adult woman of the cast comes to the same chest. */
const SHALLOW: number = 0.45;
/**
 * Own choice: a later fit whose chest misses a measure by fewer times its tolerance rests where the earlier one did, a millimetre of a
 * calliper off at most. The hollows without breasts missed the tape by more than a thousand times its own.
 */
const HOLLOW: number = 10;
const ROUNDS: number = 60;
/** Shares of the way of a least tape at which it is read, beside its own level. */
const TIGHTEST: readonly number[] = [0.25, 0.5, 0.75, 1];
/** Bracket minima more closely near the cubital fold. Fractions back from the elbow. */
const ABOVE_ELBOW: readonly number[] = [1, 0.75, 0.5, 0.25, 0.125, 0.0625, 0.03125, 0];
/** Degrees beside an axis at which the farthest point of a section is looked for. Between two of them a round of 90 mm hides 0.03 mm at most. */
const ASIDE: readonly number[] = Array.from(
  { length: 31 },
  (_, i) => 3 * i - 45,
);
/** Way to both sides of the waist, in bones, over which its girth must not fall. */
const LEVEL: number = 0.02;
/** Millimetres of girth for a bone beside the waist that pass for level. The flattest waist, 5 mm less than the ribs, then lies within 1 mm of its height. */
const LEAN: number = 1;
const SPANS: readonly [string, string] = ["Breadth", "Depth"];
const CHEST: readonly [string, string] = ["chestBreadth", "chestDepth"];

/**
 * Skin of a person's limb with the tapes that were asked for.
 *
 * A tape rises with the radius of its own station almost alone, by a full turn
 * for each millimetre. Newton's method with that slope corrects all stations at
 * once until every tape agrees. Where the person's breadth and depth are known,
 * they set the radius and the ratio, and the tape sets how square the section
 * is. If no such section has all three, the tape and the ratio stand. Where only one of
 * the two is known, the tape sets the radius and that one the ratio. The tape over the
 * bust sets the projection of the breasts, which is never negative, and their
 * points stand on the section as far apart as the person's do.
 *
 * The waist is taken where the trunk is narrowest. Where its tape is shorter than those beside it, the sides pass it
 * with the slope that makes it the least one, whatever the marks beside it add.
 *
 * The depth of the chest is taken over the breasts, as the tape over the bust is, and its breadth over the ribs, as `bareHumanRibs`
 * leaves them. What the tape has beyond the ribs then goes round the muscles beside them and not into corners. Each of the three changes with the axes and the squareness of the ribs and with the height of the breasts. On given ribs only one pair of breasts fills the tape with its
 * points in their places, so `settleHumanSizes` moves the projection, axes and both corners together. `fillHumanBust` remeasures the winning projection on its own cage. Of the chests
 * that have the three measures, it is the one whose breasts stand foremost at the bust points, and whose ribs then come nearest to the
 * girth of the form. If none has all three, the tape goes before the breadth and the depth, and what
 * this leaves of them is told.
 *
 * A free end closes round only after that, so a tape there is the one before the
 * skin closes. Where swellings leave no such skin, the nearest one stands.
 *
 * @param miss Told of each measure that the skin does not reach.
 * @param earlier Where the fit of nearly the same form came to rest. With other stations in it the search starts from the form.
 */
export function fitHumanLimb(
  form: IHumanLimbForm, { girths, owns = {}, swellings, sections = {}, chest, breast }: IHumanLimbMeasures, miss?: HumanGirthMiss, earlier?: IHumanLimbRest,
  angles?: IHumanLimbAngles,
  solve: typeof settleHumanSizes = settleHumanSizes,
): IHumanLimbSkin {
  const ribs: number = chest && breast && form.breast
    ? form.stations.findIndex(({ section }) => section === "chest")
    : -1;
  // All trials of this fit carry the same swellings. A changed tape across a bone starts a fresh fit.
  const readings: Map<number, shapeHumanLimb.ISample> = new Map();
  const workspace = prepareHumanTape();
  let chestResponse: ReturnType<typeof prepareChestResponse> | undefined;
  const tape = (samples: Float64Array, growth?: Parameters<typeof tapeHumanSkin>[1]): number =>
    tapeHumanSkin(samples, growth, workspace);
  let radial: Float64Array | undefined;
  const sampleSection = (
    skin: shapeHumanLimb.ISkin,
    place: number,
  ): Float64Array => {
    // A Map would identify the two signed zeros.
    if (Object.is(place, -0)) return skin.sample(place).radii;
    const previous = readings.get(place);
    const sample = skin.sample(place, previous?.terms, previous);
    if (previous !== sample) readings.set(place, sample);
    return sample.radii;
  };
  // At a free knot the breadth and both depths scale together. Each
  // radius is affine in the mean radius, including the static lifts.
  const scalable = !form.hip && !form.shoulder && !form.breast && !form.reach.wall &&
    form.stations.every((station) => !station.corner);
  const initialStations: IHumanLimbForm.IStation[] = [...form.stations];
  // Seed cold stations with Ramanujan's ellipse-perimeter factor plus linear superellipse
  // fullness correction so eccentric/squarer sections start within ~0.2% of their tape root.
  const initialRadii: number[] = girths.map((girth, i) => {
    const st: IHumanLimbForm.IStation = form.stations[i]!;
    // With no tape update the radius defines the requested axes. A perimeter
    // estimate would change the width of the neck and other fixed sections.
    if (st.alone || (typeof st.median?.front === "number" && st.median.behind !== undefined))
      return girth / (2 * Math.PI);
    const q: number = (1 - st.ratio) / (1 + st.ratio);
    const h: number = q * q;
    const ellipse: number = 1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h));
    const sq: number = 0.5 * (st.square + (st.squareAhead ?? st.square));
    const factor: number = ellipse * (1 + 0.55 * sq);
    return girth / (2 * Math.PI * (factor > 0.5 ? factor : 1));
  });
  const lifts: shapeHumanLimb.ILifts = shapeHumanLimb.prepareLifts(
    form.swellings,
    swellings,
    angles,
  );
  // The shortest tape goes round an ellipse of the breadth and the depth, the muscles beside it and the two foremost points. Where the
  // person's is shorter still, no chest has all of them, and a search for one comes to rest far from each.
  const short: boolean = !!(chest && breast && form.breast && breast.width < chest[0] &&
    tapeBox(chest, breast.width, form.breast.place, lifts.ribs) > breast.girth);
  let estimatedBack: number | undefined;
  if (chest && breast && ribs >= 0) {
    // Start with room under the tape. A bare cage already wider than the tape has no projection to differentiate.
    const [breadth, depth] = chest;
    const scale: number = short
      ? 2 * breast.girth / (Math.PI * (breadth + depth))
      : 1;
    initialRadii[ribs] = scale * (breadth + RIBS * depth) / 4;
    initialStations[ribs] =
      { ...initialStations[ribs]!, ratio: RIBS * depth / breadth, square: 0, squareAhead: 0 };
    // The projection changes only the front. Otherwise each trial that shortens the ribs
    // in front also takes the same depth off the back, changing the tape on both sides.
    // Keep the initial rear landmark in millimetres unless the form supplies its own
    // or the box itself must shrink. This estimate supplies no measurement or miss.
    const station = initialStations[ribs]!;
    if (!short && station.median === undefined && station.behind === undefined)
      estimatedBack = RIBS * depth / 2 - station.front * initialRadii[ribs]!;
  }
  const from: IHumanLimbRest | undefined = earlier?.stations.length === form.stations.length &&
    form.stations.every(({ section, level, alone }, i) => {
      const other = earlier.stations[i]!;
      return section === other.section && level === other.level && alone === other.alone;
    })
    ? earlier
    : undefined;
  const begun: boolean = !!from;
  if (from) form.stations.forEach(({ alone, beside, outside, ceiling, median }, i) => {
    // The laid form states the others whole. Here it states where the section lies, and the search what it is like.
    if (alone || beside !== undefined) return;
    const { ratio, square, squareAhead, lean, behind, side } = from.stations[i]!;
    const pinned: boolean = typeof median?.front === "number" && median?.behind !== undefined;
    if (pinned) {
      // Neck-base stations pinned on both medians keep caller-varied girth, ratio and squareness; carry only the rear offset scaled to the new radius.
      if (behind !== undefined && initialRadii[i]! > 0)
        initialStations[i] = { ...initialStations[i]!, behind: behind * from.radii[i]! / initialRadii[i]! };
      return;
    }
    initialRadii[i] = from.radii[i]!;
    const solved: boolean = sections[i] !== undefined || i === ribs;
    initialStations[i] = {
      ...initialStations[i]!,
      ...(solved && { ratio, square }),
      ...(solved && squareAhead !== undefined && { squareAhead }),
      ...((outside !== undefined || ceiling !== undefined) && { side }),
      ...(lean !== undefined && { lean }),
      ...(behind !== undefined && { behind }),
    };
  });
  const initialRelief: number[] = [...(from?.relief ?? [])];
  interpolateIntermediateSections(initialStations, initialRelief);
  const waist = form.stations.findIndex(
    (station) => station.section === "waist",
  );
  let state: IState = {
    relief: initialRelief,
    radii: initialRadii,
    stations: initialStations,
    height: from?.height ?? 0,
    held: from?.held ?? girths.map(
      (_, i) => sections[i]?.every((span) => span !== undefined) !== true,
    ),
  };
  const open: IHumanLimbForm.IReach = { ...form.reach, round: undefined };
  const frontCorner: number | undefined = form.stations.find(({ corner }) => corner === "front")?.place;
  const behindCorner: number | undefined = form.stations.find(({ corner }) => corner === "behind")?.place;
  const clearOfCorners = (at: number): boolean =>
    (frontCorner === undefined || Math.abs(at - frontCorner) >= HUMAN_MEDIAN_CORNER.way) &&
    (behindCorner === undefined || Math.abs(at - behindCorner) >= HUMAN_MEDIAN_CORNER.way);
  let repeated: ReturnType<typeof bareHumanRibs.prepare> | undefined;
  /** Breadth over the ribs of a section without its breasts. */
  const spanRibs = (
    radii: Float64Array,
    place: number,
    span: (section: Float64Array, along: 0) => number,
  ): number => {
    const marks = lifts.ribs;
    if (!marks.length) return span(radii, 0);
    if (ribs < 0) return span(bareHumanRibs(radii, place, marks), 0);
    repeated ??= bareHumanRibs.prepare(marks);
    return repeated(radii, place, span);
  };
  // The lower the point hangs, the longer its way up to where the breast has run out of the chest wall, at the level of the notch.
  const notch: number | undefined = form.stations.find(({ level }) => level === "suprasternale")?.place;
  const support = breast && form.breast && {
    ...form.breast, upper: Math.max(form.breast.upper, (notch ?? 0) - form.breast.place),
    ...(breast.fullness !== undefined && { fullness: breast.fullness }),
    ...(breast.sag !== undefined && { sag: breast.sag }),
  };
  let fittedHalf: number | undefined;
  let chests: number = 0;
  let best: { readonly state: IState; readonly misses: readonly IMiss[]; readonly rank: rankHumanLimbFit.IRank; readonly mound?: IHumanMound } | undefined;
  let trials: number = 0;
  let selected: number = 0;
  let movement: number = 0;
  let balance: IHumanLimbRest["balance"];
  for (let round: number = 0; round < ROUNDS; ++round) {
    const { radii, stations, held, relief }: IState = state;
    const cut: shapeHumanLimb.ISkin = shapeHumanLimb(
      { ...form, stations, reach: open },
      radii,
      swellings,
      undefined,
      lifts,
    );
    const whole: IHumanLimbSkin = open.wall
      ? { middle: cut.middle, radius: cut.radiusUnwalled }
      : cut;
    const misses: IMiss[] = [];
    const next = {
      relief,
      radii: [...radii],
      stations: [...stations],
      height: state.height,
      held: [...held],
    };
    // Sides that the median sets keep their millimetres while the radius under them changes.
    const sides: { front?: number; behind?: number; more: number }[] = stations.map(
      () => ({ more: 0 }),
    );
    const step = (
      i: number,
      skin: Float64Array,
      size: Parameters<typeof stepHumanSection>[3],
      error: number,
      known?: Parameters<typeof stepHumanSection>[7],
    ): void => {
      const { ratio, square, front }: IHumanLimbForm.IStation = stations[i]!;
      const { behind, more } = sides[i]!;
      const nearer = stepHumanSection(
        { radius: radii[i]!, ratio, square, held: held[i]! },
        behind === undefined ? null : [behind - more + front * radii[i]!, more],
        skin,
        size,
        error,
        round > ROUNDS / 3,
        cut.outline,
        known,
      );
      next.stations[i] =
        { ...next.stations[i]!, ratio: nearer.ratio, square: nearer.square };
      [next.radii[i], next.held[i]] = [nearer.radius, nearer.held];
    };
    form.stations.forEach((
      { place, girth, least, section, calipers, level, median, outside, ceiling, beside, alone, side },
      i,
    ) => {
      // The stated sides are those of the section's own form. The tape goes round what the plane beside the limb leaves of it.
      let [inner, outer]: [number, number] = [0, 0];
      if (beside !== undefined) {
        const drawn: number = whole.middle(place)[0] + (outside === undefined ? whole.radius(place, 0) : reachSection(whole, place, 0));
        misses.push(weigh("the half breadth", place, beside, drawn, CALLIPER));
        inner = beside - drawn;
      }
      if (outside !== undefined || ceiling !== undefined) {
        const extent: number = reachSection(whole, place, 180);
        const drawn: number = extent - whole.middle(place)[0];
        // Measure a free arm from the original centre at this round's
        // radius. A previous trial may already have moved it inwards.
        const asked: number = outside ?? Math.min(ceiling!, extent - side * radii[i]!);
        misses.push(weigh("the outer side", place, asked, drawn, CALLIPER));
        outer = asked - drawn;
      }
      // One side alone widens the section or moves it. Both together do the one by their mean and the other by half their difference.
      const wider: number = beside === undefined ? 0 : outside === undefined ? inner : (inner + outer) / 2;
      if (beside !== undefined) {
        const full: number = 2 * radii[i]!;
        next.stations[i] = { ...next.stations[i]!, ratio: full / (full / (1 + stations[i]!.ratio) + wider) - 1 };
        if (alone === "side") return;
      }
      if (outside !== undefined || ceiling !== undefined)
        next.stations[i] = { ...next.stations[i]!, side: stations[i]!.side + (wider - outer) / radii[i]! };
      if (median) {
        const [, middle]: readonly [number, number] = whole.middle(place);
        const own: IHumanLimbForm.IStation = stations[i]!;
        // The skin follows either side by as much as that side moves.
        const off = (measure: string, asked: number, drawn: number): number => {
          misses.push(weigh(level ?? measure, place, asked, drawn, CALLIPER));
          return asked - drawn;
        };
        // The front counts from the depth of the ratio, which goes back by as much as the breadth grows.
        if (typeof median.front === "number")
          sides[i]!.front = own.front * radii[i]! + wider + off("the median in front", median.front, middle + whole.radius(place, 90));
        if (typeof median.behind === "number") {
          const more: number = -off("the median behind", median.behind, middle - whole.radius(place, 270));
          sides[i] = { ...sides[i]!, behind: (own.behind ?? 2 * own.ratio / (1 + own.ratio) - own.front) * radii[i]! + more, more };
        }
        // Between two sides that the median sets, a tape has nothing left to size.
        if (typeof median.front === "number" && median.behind !== undefined)
          return;
      }
      if (alone) return;
      // The breadth and the depth over the breasts size this one below.
      if (i === ribs) return;
      const own: readonly (number | undefined)[] | undefined = sections[i];
      const sampled: Float64Array = sampleSection(cut, place);
      const growth = scalable && !own && !least && !median && beside === undefined &&
        outside === undefined && ceiling === undefined && section !== "waist" && !Object.is(place, -0)
        ? { terms: readings.get(place)!.terms, value: 0 }
        : undefined;
      const corner = own && !held[i] && !least && clearOfCorners(place) &&
        own[0] !== undefined && own[1] !== undefined
        ? { terms: undefined, value: 0, radial: radial ??= new Float64Array(HUMAN_TAPE_DIRECTIONS.length) }
        : undefined;
      const taped: number = tape(sampled, corner ?? growth);
      const drawn: number = Math.min(taped, ...(least ? TIGHTEST.map((
        share,
      ) => tape(sampleSection(cut, place + share * least))) : []));
      const error: number = girths[i]! - drawn;
      const measure = owns[i] ?? girth;
      misses.push(weigh(measure, place, girths[i]!, drawn, TOLERANCE));
      // The waist is the least section between the crest and the ribs. The marks beside it would take that to another height, so its sides lean against them.
      if (
        section === "waist" && girths[i]! < Math.min(girths[i - 1] ?? 0, girths[i + 1] ?? 0)
      ) {
        const [below, above]: [number, number] = [tape(sampleSection(cut, place - LEVEL)), tape(sampleSection(cut, place + LEVEL))];
        const rise: number = (above - below) / (2 * LEVEL);
        misses.push({ measure, place, asked: girths[i]!, drawn: Math.min(below, above), off: Math.abs(rise) / LEAN, yields: false });
        next.stations[i] = { ...next.stations[i]!, lean: (stations[i]!.lean ?? 0) - rise / Math.PI };
      }
      if (!own) {
        // A bare section reaches the target in one proportional step.
        // With lifts the active edges may change. The next round always
        // checks the new hull, including any bridges it has gained or lost.
        const radius = radii[i]!;
        const trial = growth && growth.value > 0 && radius > 0
          ? radius + radius * error / growth.value
          : NaN;
        next.radii[i] = Number.isFinite(trial) && trial > 0 ? trial : radius + error / (2 * Math.PI);
        return;
      }
      const both: boolean = own[0] !== undefined && own[1] !== undefined;
      // A tape goes round at least twice the breadth and twice the depth of what it holds. A lone size
      // beyond that has no section, so the tape stands on the proportion and the size is only told.
      const size: number | undefined = own[0] ?? own[1];
      const beyond: boolean = !both && size !== undefined && 2 * size >= girths[i]!;
      const breadth: number | undefined = own[0] === undefined
        ? undefined
        : section === "chest" ? spanRibs(sampled, place, spanHumanSkin)
        : calipers?.[0] === "bimalleolarBreadth" ? spanHumanAnkle(sampled) : spanHumanSkin(sampled, 0);
      const depth: number | undefined = own[1] !== undefined ? spanHumanSkin(sampled, 90) : undefined;
      if (breadth !== undefined)
        misses.push(weigh(calipers?.[0] ?? `${section}${SPANS[0]}`, place, own[0]!, breadth, CALLIPER, both ? held[i] : beyond));
      if (depth !== undefined)
        misses.push(weigh(calipers?.[1] ?? `${section}${SPANS[1]}`, place, own[1]!, depth, CALLIPER, both ? held[i] : beyond));
      if (beyond) next.radii[i] = radii[i]! + error / (2 * Math.PI);
      else step(i, sampled, [own[0], own[1]], error, {
        drawn: taped, breadth, depth, radial: corner?.radial, side: stations[i]!.side,
        wall: corner && open.wall ? readings.get(place)?.wall : undefined,
      });
      // Keep the elbow tape at the olecranon. The ankle's sliding minimum
      // would enlarge this tape if the flexor hollow above it ran too deep.
      // Once the end fits, constrain the incoming slope of both side lines.
      const proximal: IHumanLimbForm.IStation | undefined = stations[i - 1];
      if (calipers?.[0] === "elbowSkinBreadth" && proximal?.girth.proximalElbowGirth !== undefined &&
        Math.abs(error) <= TOLERANCE) {
        const span: number = place - proximal.place;
        let correction: number = 0;
        const constrain = (at: number, length: number): void => {
          const shortfall: number = girths[i]! - length;
          if (shortfall <= TOLERANCE || at <= proximal.place || at >= place) return;
          misses.push(weigh("minimum girth above the elbow", at, girths[i]!, length, TOLERANCE));
          // The endpoint slope contributes -span * back * (1-back)^2
          // to each half breadth. Use the waist's perimeter derivative.
          const back: number = (place - at) / span;
          const weight: number = span * back * (1 - back) * (1 - back);
          correction = Math.max(correction, shortfall / (Math.PI * weight));
        };
        const guards: number[] = ABOVE_ELBOW.map((back) => back === 1 ? proximal.place : place - back * span);
        const lengths: number[] = guards.map((at) => {
          if (at === place) return taped;
          const length: number = tape(sampleSection(cut, at));
          constrain(at, length);
          return length;
        });
        // A short trough can lie between two adequate readings. Refine
        // each bracket and the final approach to the fixed elbow tape.
        // Keep moving trial sections out of the cache of fixed guards.
        const resolution: number = span * TOLERANCE / girths[i]!;
        for (let j = 1; j + 1 < guards.length; ++j) {
          const valley: boolean = lengths[j]! <= lengths[j - 1]! && lengths[j]! <= lengths[j + 1]!;
          if (!valley && j + 2 !== guards.length) continue;
          const low: number = guards[valley ? j - 1 : j]!;
          const high: number = guards[j + 1]!;
          const least = AutoMovieGeometryMath.bracketedMinimum((at) => {
            const known: number = guards.indexOf(at);
            return known < 0 ? tape(cut.sample(at).radii) : lengths[known]!;
          }, low, high, resolution, ROUNDS);
          constrain(least.at, least.value);
        }
        if (correction > 0) {
          const lean: number = (stations[i]!.lean ?? 0) - correction;
          next.stations[i] = { ...next.stations[i]!, lean };
        }
      }
    });
    /** How far the chest still goes to where its sizes rest, against a calliper. */
    let moved: number = 0;
    let direct: IHumanLimbRest["balance"];
    let mound: IHumanMound | undefined;
    if (breast && support) {
      const base: typeof support = fittedHalf === undefined ? support : { ...support, half: fittedHalf };
      const { place } = base;
      const section = sampleSection(cut, place);
      const filled: ReturnType<typeof fillHumanBust> = breast.projection === undefined
        ? fillHumanBust(cut, section, base, breast, state.height, tape)
        : fillHumanBust.project(cut, section, base, breast, breast.projection, new Float64Array(section.length));
      mound = filled.mound;
      if (breast.baseWidth !== undefined) {
        // Measure on this trial's bare ribs. A new half angle changes
        // both the apex direction and the fitted cage on the next trial.
        const { direction } = mound;
        const chord = (angle: number): number => {
          if (angle === 0) return 0;
          const inner = Math.min(angle, Math.max(angle / 2, 90 - direction));
          const a = cut.radius(place, direction - angle);
          const b = cut.radius(place, direction + inner);
          const sine = AutoMovieGeometryMath.sin((angle + inner) * Math.PI / 360);
          return Math.sqrt((a - b) * (a - b) + 4 * a * b * sine * sine);
        };
        const width = breast.baseWidth;
        const measured = chord(base.half);
        misses.push(weigh("breastBaseWidth", place, width, measured, CALLIPER));
        if (Math.abs(measured - width) > CALLIPER / 10) {
          const angle = AutoMovieGeometryIllinois.root((one) => chord(one) - width, 0, 90, CALLIPER / 10, 40);
          fittedHalf = angle === null ? 90 : angle > 0 ? angle : base.half;
        }
      }
      const { mound: { height }, full: drawn } = filled;
      next.height = height;
      // The chest rests where its sizes come nearest to what was asked, whether they meet it or not.
      misses.push(
        weigh(
          "chestCircumference",
          place,
          breast.girth,
          filled.girth ?? tape(drawn),
          TOLERANCE,
          true,
        ),
      );
      if (height > 0) misses.push(weigh("bustPointWidth", place, breast.width, 2 * pointHumanBust(drawn,
        (turn) => raiseHumanBust(cut.radius(place, turn), filled.mound, turn, 0)), CALLIPER, true));
      if (chest && ribs >= 0) {
        misses.push(
          weigh(CHEST[0], place, chest[0], spanRibs(section, place, spanHumanSkin), CALLIPER, true),
          weigh(CHEST[1], place, chest[1], spanHumanSkin(drawn, 90), CALLIPER, true),
        );
        const own: IHumanLimbForm.IStation = stations[ribs]!;
        if (estimatedBack !== undefined) sides[ribs]!.behind = estimatedBack;
        // Work at a mean radius of SQUARED mm. A similar chest then has the same trial axes,
        // corner weights and projection against the median. The reports above stay in actual mm.
        const scale: number = breast.girth / (2 * Math.PI * SQUARED);
        const lay = (
          [, across, ahead, square, front]: readonly number[],
        ): { readonly radius: number; readonly station: IHumanLimbForm.IStation } => {
          const radius: number = scale * (across! + ahead!) / 2;
          const { behind }: { behind?: number } = sides[ribs]!;
          return {
            radius,
            station: {
              ...own,
              ratio: ahead! / across!,
              square: square! / SQUARED,
              squareAhead: front! / SQUARED,
              ...(behind !== undefined && { behind: behind / radius }),
            },
          };
        };
        const canDirect: boolean = !open.wall && !Object.is(place, -0) && clearOfCorners(place);
        const directRibs: boolean = canDirect && place === own.place
          && !own.alone && own.median?.front !== null && own.median?.behind !== null;
        const baseTerms: shapeHumanLimb.ITerms | undefined = canDirect ? readings.get(place)?.terms : undefined;
        const localSampler = !directRibs && canDirect
          ? prepareChestSampler(stations, radii, form.reach.even, ribs, relief, place, cut.outline, baseTerms)
          : undefined;
        const directRow = directRibs ? new Float64Array(HUMAN_TAPE_DIRECTIONS.length) : undefined;
        // The stored balance of an isolated unmarked station is
        // defined by a bounded displacement of every size. Retain
        // that independent reading when certifying its movement.
        const isolated = (begun || round) && directRibs && !short && !baseTerms &&
          !lifts.ribs.length && (waist < 0 || ribs <= waist + 1);
        const response = directRow && !isolated
          ? (chestResponse ??= prepareChestResponse(directRow.length)) : undefined;
        const sampleCage = ({ station, radius }: ReturnType<typeof lay>): Float64Array => {
          let cage: Float64Array;
          if (directRibs) {
            const breadthAt: number = ((2 / (1 + station.ratio) + station.side) * radius
              + (2 / (1 + station.ratio) - station.side) * radius) / 2;
            const aheadAt: number = (station.front + 2 * station.ratio / (1 + station.ratio)) * radius;
            const middleAt: number = station.median?.middle ?? station.front * radius;
            const depthAt: number = aheadAt - middleAt;
            const behindAt: number = (station.behind ?? 2 * station.ratio / (1 + station.ratio) - station.front) * radius
              + middleAt;
            cage = sampleStationDirect(
              cut.outline,
              breadthAt,
              depthAt,
              behindAt,
              station.square,
              station.squareAhead ?? station.square,
              baseTerms,
              directRow,
              response && {
                columns: response.ribs.columns, scale,
                shift: station.median?.middle === undefined ? 0 : station.front / 2,
                back: (sides[ribs]!.behind !== undefined ? 0 : (station.behind ?? -station.front) / 2)
                  + (station.median?.middle === undefined ? station.front / 2 : 0),
                followsDepth: station.behind === undefined,
              },
            );
          } else if (localSampler) {
            cage = localSampler(station, radius);
          } else {
            const trial: IHumanLimbForm.IStation[] = [...stations];
            trial[ribs] = station;
            interpolateIntermediateSections(trial, relief);
            const skin: shapeHumanLimb.ISkin = shapeHumanLimb(
              { ...form, stations: trial, reach: open },
              radii.map((one, i) => (i === ribs ? radius : one)),
              swellings,
              undefined,
              lifts,
            );
            cage = sampleSection(skin, place);
          }
          return cage;
        };
        // The first Jacobian column changes only the projection. It shares
        // the trial's rib contour, hull, and callipers. The scratch row
        // never escapes the residual evaluation.
        const row = new Float64Array(HUMAN_TAPE_DIRECTIONS.length);
        let previousCage: {
          sizes: readonly number[]; cage: Float64Array; width: number; acrossCage: number; girth: number;
        } | undefined;
        const ribsOf = (sizes: readonly number[]) => {
          if (previousCage && sizes.every((size, i) => i === 0 || Object.is(size, previousCage!.sizes[i])))
            return previousCage;
          const cage = sampleCage(lay(sizes));
          const width = spanRibs(cage, place, (bare) => spanHumanRays(bare, 0, response?.bare));
          const acrossCage = lifts.ribs.length ? spanHumanRays(cage, 0, response?.ribs) : width;
          previousCage = { sizes, cage, width, acrossCage, girth: tape(cage, response?.cageTape) };
          return previousCage;
        };
        let projection: ReturnType<typeof fillHumanBust.project> | undefined;
        let trialSizes: readonly number[] | undefined;
        const missesOf = (sizes: readonly number[]): readonly number[] => {
          ++chests;
          const { cage, width, acrossCage, girth } = ribsOf(sizes);
          trialSizes = sizes;
          projection = fillHumanBust.project(
            readBetweenRays(cage), cage, base, breast, scale * sizes[0]!, row,
          );
          const { full, ahead, slant } = projection;
          // A low apex may lie behind the skin between the breasts.
          // Read both jaws and the first quadrant from the tape's own
          // coordinates before any subsequent trial touches them.
          const fullGirth = tape(full, response?.fullTape);
          const [acrossFull, depth, crest] = spanHumanRays(full, workspace);
          const square: number = form.stations[ribs]!.square;
          return [
            (fullGirth - breast.girth) / (scale * FIRST),
            // If the tape cannot surround the requested box, preserve its proportion while both callipers yield.
            (width - chest[0]) / (scale * (short ? CAGE.breadth : CALLIPER)),
            short ? (depth - width * chest[1] / chest[0]) / (scale * FIRST) : (depth - chest[1]) / (scale * CALLIPER),
            slant / (scale * SLANT), Math.min(0, (ahead - full[90]!) / scale - BEFORE, (ahead - crest) / scale) / CALLIPER,
            (girth - girths[ribs]!) / (scale * CAGE.girth),
            // A tape too short for the box leaves no room for breasts that stand too far before the ribs.
            short ? 0 : (cage[90]! + cage[270]! - RIBS * chest[1]) / (scale * CAGE.depth),
            (acrossFull - acrossCage) / (scale * CAGE.beside),
            (sizes[3]! / SQUARED - square) / CAGE.square, (sizes[4]! / SQUARED - square) / CAGE.square,
          ];
        };
        const differentiate = (sizes: readonly number[]) => {
          if (!response) return undefined;
          // A shortened trial can lose to its full step. Restore the
          // accepted support before reading any of its derivatives.
          if (sizes !== trialSizes) missesOf(sizes);
          if (!projection || !previousCage || !response.fullTape.value || !response.cageTape.value)
            return undefined;
          const { mound, point, ahead, full } = projection;
          const apex = aimHumanBreast.differentiate(readBetweenRays(previousCage.cage), mound, point,
            response.ribs.columns.map(readBetweenRays), scale);
          if (!apex) return undefined;
          const { direction, half, height } = mound;
          const gap = 90 - direction;
          const inner = Math.min(half, Math.max(half / 2, gap));
          if (gap === half || gap === half / 2) return undefined;
          const columns = response.full.columns;
          for (let j = 0; j < columns.length; ++j) columns[j]!.set(response.ribs.columns[j]!);
          const lift = moundHumanBreast.prepareZero(half, inner);
          const wraps = direction < half;
          const end = wraps ? 359 : 90;
          for (let d = 0; d <= end; ++d) {
            const left = wraps ? AutoMovieGeometryMath.shortestDegrees(d - direction) : d - direction;
            const right = wraps ? AutoMovieGeometryMath.shortestDegrees(180 - direction - d) : 180 - direction - d;
            const [l, a] = moundHumanBreast.slopeZero(half, inner, left);
            const [r, b] = moundHumanBreast.slopeZero(half, inner, right);
            const rate = -height * (l + r + (inner === gap ? a + b : 0));
            const raised = scale * (lift(left) + lift(right));
            for (let j = 0; j < columns.length; ++j) {
              const column = columns[j]!;
              const change = (j === 0 ? raised : 0) + rate * apex[j]!.direction;
              column[d] = response.ribs.columns[j]![d]! + change;
              if (!wraps) column[180 - d] = column[d]!;
            }
          }
          const [, , crest] = spanHumanRays(full, workspace, response.full);
          const middle = full[90]! + scale * BEFORE;
          const cageWidth = lifts.ribs.length ? response.ribs.width : response.bare.width;
          return columns.map((column, j) => {
            const bare = response.ribs.columns[j]!;
            const width = response.bare.width[j]!;
            const depth = response.full.depth[j]!;
            const low = apex[j]!.ahead - (middle >= crest ? column[90]! : response.full.crest[j]!);
            let tapeGain = 0, ribGain = 0;
            for (let k = 0; k < column.length; ++k) {
              tapeGain += column[k]! * response.fullTape.radial[k]!;
              ribGain += bare[k]! * response.cageTape.radial[k]!;
            }
            return [
              tapeGain / (scale * FIRST),
              width / (scale * (short ? CAGE.breadth : CALLIPER)),
              short ? (depth - width * chest[1] / chest[0]) / (scale * FIRST) : depth / (scale * CALLIPER),
              apex[j]!.slant / (scale * SLANT),
              ahead < Math.max(middle, crest) ? low / (scale * CALLIPER) : 0,
              ribGain / (scale * CAGE.girth),
              short ? 0 : (bare[90]! + bare[270]!) / (scale * CAGE.depth),
              (response.full.width[j]! - cageWidth[j]!) / (scale * CAGE.beside),
              j === 3 ? 1 / (SQUARED * CAGE.square) : 0, j === 4 ? 1 / (SQUARED * CAGE.square) : 0,
            ];
          });
        };
        const across: number = 2 * radii[ribs]! / ((1 + own.ratio) * scale);
        const from: readonly number[] = [
          height / scale,
          across,
          across * own.ratio,
          own.square * SQUARED,
          (own.squareAhead ?? own.square) * SQUARED,
        ];
        const axis: readonly [number, number] = [
          AXIS[0] * SQUARED,
          AXIS[1] * SQUARED,
        ];
        const corners: readonly [number, number] = [
          HUMAN_SQUARE_LIMITS[0] * SQUARED,
          HUMAN_SQUARE_LIMITS[1] * SQUARED,
        ];
        const projectionBounds: readonly [number, number] = breast.projection === undefined
          ? [0, SQUARED] : [height / scale, height / scale];
        const bounds = [projectionBounds, axis, axis, corners, corners] as const;
        const settle = (sizes: readonly number[], rounds: number): readonly number[] =>
          solve(missesOf, sizes, bounds, rounds, undefined, differentiate);
        // Ribs that are too deep already fill the tape, so no breast stands out and the slopes do not tell the way back. From shallow
        // ones the breasts come down as the ribs come forward. Scaling an oversized box to the tape still leaves the same deep ratio.
        // A settled round keeps the current skin, never its proposed step.
        // Only the movement of that step enters the rank. At a direct cut
        // without relief, wall or muscle terms, these scalars determine all
        // ten residuals at every probe, including the first projection seed.
        // A different corner target alone can change the descent even if
        // every tape agrees. Never infer movement from a small tape error.
        const inputs = isolated &&
          from.every((size, i) => {
            const [low, high] = bounds[i]!;
            return size > low && size < high;
          })
          ? [
            ...from, own.side, own.front, own.median?.middle, sides[ribs]!.behind,
            sides[ribs]!.behind === undefined ? own.behind : undefined, Number(!!form.hip),
            place, base.half, base.fold, base.upper, height,
            breast.width, breast.girth, chest[0], chest[1], girths[ribs], form.stations[ribs]!.square,
          ]
          : undefined;
        const previous = earlier?.balance;
        if (round === 0 && inputs && previous &&
          previous.section.length === inputs.length &&
          inputs.every((value, i) => Object.is(value, previous.section[i])) &&
          rankHumanLimbFit([previous.movement, ...misses.map(({ off, yields }) => yields ? 0 : off)]).settled) {
          moved = previous.movement;
          direct = previous;
        } else {
          let to: readonly number[];
          if (begun || round || breast.projection !== undefined) to = settle(from, TOGETHER);
          else {
            // At zero height a deep cage has no slope into the shallow
            // basin. Compete both the measured cage and the shallow basin
            // from their actual bust tapes so the coupled fit cannot stall
            // on the steep tape manifold.
            const start = [0, across, SHALLOW * across, 0, 0];
            const { cage: shallowCage } = ribsOf(start);
            const shallowSeed = fillHumanBust(readBetweenRays(shallowCage), shallowCage, base, breast, height, tape);
            const shallowFit = settle([shallowSeed.mound.height / scale, ...start.slice(1)], ALONE);
            const { cage: deepCage } = ribsOf(from);
            const deepSeed = fillHumanBust(readBetweenRays(deepCage), deepCage, base, breast, height, tape);
            const deepFit = settle([deepSeed.mound.height / scale, ...from.slice(1)], ALONE);
            const score = (candidate: readonly number[]): number =>
              missesOf(candidate).reduce((sum, entry) => sum + entry * entry, 0);
            to = score(deepFit) < score(shallowFit) ? deepFit : shallowFit;
          }
          next.height = scale * to[0]!;
          moved = scale * Math.max(...to.map((size, i) => Math.abs(size - from[i]!))) / CALLIPER;
          if (inputs) direct = { movement: moved, section: inputs };
          const { radius, station } = lay(to);
          next.stations[ribs] =
            { ...next.stations[ribs]!, ratio: station.ratio, square: station.square, squareAhead: station.squareAhead };
          next.radii[ribs] = radius;
        }
      }
    }
    sides.forEach(({ front, behind }, i) => {
      next.stations[i] = {
        ...next.stations[i]!,
        ...(front !== undefined && { front: front / next.radii[i]! }), ...(behind !== undefined && { behind: behind / next.radii[i]! }),
      };
    });
    // The tape below the breasts does not give another maximum breadth. A rib that would stand past the line from a smaller waist
    // to the chest carries the remaining tape in its corners. The chest is read between the stations, so it answers this rib and the
    // rib answers the chest. Radius and corners each a round behind the other swing for ever: both are found together on the next chest.
    // The current trial may win even when its proposed successor loses.
    // Fork its corner values only on the first change of this round.
    let pending: number[] | undefined;
    if (waist >= 0 && ribs > waist) for (let i = waist + 1; i < ribs; ++i) {
      const { place, median, alone } = stations[i]!;
      if (alone || median?.front !== null || girths[waist]! >= girths[i]!)
        continue;
      const { place: low } = stations[waist]!;
      const { place: high } = stations[ribs]!;
      const { behind } = sides[i]!;
      const lay = (radius: number, corners: number): { stations: IHumanLimbForm.IStation[]; radii: number[] } => {
        const trial: IHumanLimbForm.IStation[] = [...next.stations];
        if (behind !== undefined)
          trial[i] = { ...trial[i]!, behind: behind / radius };
        const more: number[] = [...next.relief];
        more[i] = corners;
        interpolateIntermediateSections(trial, more);
        return { stations: trial, radii: next.radii.map((one, k) => (k === i ? radius : one)) };
      };
      const baseTrial = lay(next.radii[i]!, 0);
      const baseStation: IHumanLimbForm.IStation = baseTrial.stations[i]!;
      const { square, squareAhead = square } = baseStation;
      const room: number = Math.max(0, HUMAN_SQUARE_LIMITS[1] - Math.max(square, squareAhead));
      const directRib: boolean = !open.wall && !Object.is(place, -0)
        && baseStation.median?.behind !== null
        && clearOfCorners(low) && clearOfCorners(place) && clearOfCorners(high);
      let read: (radius: number, corners: number) => readonly [tape: number, past: number];
      if (directRib) {
        const baseSkin: shapeHumanLimb.ISkin = shapeHumanLimb(
          { ...form, stations: baseTrial.stations, reach: open }, baseTrial.radii, swellings, undefined, lifts,
        );
        const lower: number = spanRibs(sampleSection(baseSkin, low), low, spanHumanRays);
        const upper: number = spanRibs(sampleSection(baseSkin, high), high, spanHumanRays);
        sampleSection(baseSkin, place);
        const ribTerms: shapeHumanLimb.ITerms | undefined = readings.get(place)?.terms;
        const baseDepth: number = 2 * baseTrial.radii[i]! * baseStation.ratio / (1 + baseStation.ratio);
        const aheadAt: number = baseSkin.middle(place)[1] + baseDepth;
        read = (radius: number, corners: number): readonly [tape: number, past: number] => {
          const breadthAt: number = ((2 / (1 + baseStation.ratio) + baseStation.side) * radius
            + (2 / (1 + baseStation.ratio) - baseStation.side) * radius) / 2;
          const depthAt: number = 2 * radius * baseStation.ratio / (1 + baseStation.ratio);
          const behindRaw: number = behind !== undefined
            ? behind
            : (baseStation.behind ?? 2 * baseStation.ratio / (1 + baseStation.ratio) - baseStation.front) * radius;
          const section: Float64Array = sampleStationDirect(
            cut.outline,
            breadthAt,
            depthAt,
            behindRaw + (aheadAt - depthAt),
            square + corners,
            squareAhead + corners,
            ribTerms,
          );
          return [
            tape(section) - girths[i]!,
            upper <= lower ? -Infinity : spanRibs(section, place, spanHumanRays)
              - lower - (upper - lower) * (place - low) / (high - low),
          ];
        };
      } else {
        /** By how much the tape is too long, and the rib past the line. */
        read = (radius: number, corners: number): readonly [tape: number, past: number] => {
          const trial = lay(radius, corners);
          const skin: shapeHumanLimb.ISkin = shapeHumanLimb(
            { ...form, stations: trial.stations, reach: open }, trial.radii, swellings, undefined, lifts,
          );
          const lower = spanRibs(sampleSection(skin, low), low, spanHumanRays);
          const section = sampleSection(skin, place);
          const upper = spanRibs(sampleSection(skin, high), high, spanHumanRays);
          return [
            tape(section) - girths[i]!,
            upper <= lower ? -Infinity : spanRibs(section, place, spanHumanRays)
              - lower - (upper - lower) * (place - low) / (high - low),
          ];
        };
      }
      const last: number = relief[i] ?? 0;
      const [radius, corners] = tightenHumanRib(read, next.radii[i]!, last, room, TOLERANCE / 10, CALLIPER / 10);
      next.radii[i] = radius;
      if (!Object.is(relief[i], corners)) {
        if (!pending) {
          pending = [...relief];
          next.relief = pending;
        }
        pending[i] = corners;
      }
      next.stations[i] = lay(radius, corners).stations[i]!;
      moved =
        Math.max(moved, Math.abs(corners - last) * radius / CALLIPER);
    }
    interpolateIntermediateSections(next.stations, next.relief);
    const offs: number[] = [
      moved,
      ...misses.map(({ off, yields }) => (yields ? 0 : off)),
    ];
    const rank = rankHumanLimbFit(offs, best?.rank);
    trials = round + 1;
    if (rank !== best?.rank) {
      best = { state: mound ? { ...state, height: mound.height } : state, misses, rank, mound };
      selected = trials;
      movement = moved;
      balance = rank.settled ? direct : undefined;
    }
    if (rank.settled) break;
    state = next;
  }
  // Neither the independent retry nor later ad hoc tapes use the trial tables.
  repeated = undefined;
  // A search by slopes can rest in a hollow where the chest misses what it can have. One that left the hollow of the earlier rest, and is
  // twice as far off there, is given up for the form's own. A chest that no ribs meet is as far off as before and stands.
  const missed: number = Math.max(0, ...best!.misses.map(({ off, yields }) => (yields ? off : 0)));
  if (from && ribs >= 0 && !short && missed > Math.max(HOLLOW, 2 * from.missed)) {
    const own: IHumanLimbSkin = fitHumanLimb(form, { girths, owns, swellings, sections, chest, breast }, miss, undefined, angles, solve);
    return { ...own, rest: { ...own.rest!, rounds: own.rest!.rounds + trials, trials: own.rest!.trials + chests } };
  }
  const { radii, stations }: IState = best!.state;
  if (miss) for (
    const { measure, place, asked, drawn, yields } of
    findings(best!.misses)
  ) {
    const i: number = ribs >= 0 && place === support?.place
      ? ribs
      : stations.findIndex((station) => station.place === place);
    const station: IHumanLimbForm.IStation | undefined = stations[i];
    const corners: string = station
      ? ` Corners ${station.square}, ${station.squareAhead ?? station.square}.`
      : "";
    const mode: string = place === support?.place
      ? short
        ? "short tape"
        : ribs >= 0
          ? "joint fit"
          : "projection"
      : yields
        ? "fixed corners"
        : "active";
    // Other measure names in a finding would make it appear to report those misses too.
    const section = place === support?.place && best!.mound
      ? ` Projection ${best!.mound.height} mm.` + (i === ribs && ribs >= 0 ? ` Rib radius ${radii[i]} mm.` : "")
      : "";
    miss(measure, place, asked, drawn,
      `Trial ${selected}/${trials} (${best!.rank.settled ? "settled" : "limit"}), ${mode}, rank ${best!.rank.total}, movement ${movement} callipers.${corners}`
      + section);
  }
  const fitted = { ...form, stations };
  const skin = shapeHumanLimb(fitted, radii, swellings, best!.mound, lifts);
  let bare = best!.mound ? undefined : skin;
  return {
    ...skin,
    ...(best!.mound && { mound: best!.mound }),
    ribs: (place) => {
      bare ??= shapeHumanLimb(fitted, radii, swellings, undefined, lifts);
      return spanHumanSkin(bareHumanRibs(bare.sample(place).radii, place, lifts.ribs), 0);
    },
    rest: {
      ...best!.state, rounds: trials, trials: chests, missed, ...(balance && { balance }),
      ...(angles && { worst: best!.misses.reduce((worst, { off }) => Math.max(worst, off), 0) }),
    },
  };
}

interface ILineSlot {
  line?: ((place: number) => number) | undefined;
  readonly places: readonly number[];
  readonly values: number[];
  readonly corner: number | undefined;
  readonly lean: readonly [number, number] | undefined;
  readonly shoulder: number | undefined;
  readonly acromion: number | undefined;
  readonly through: number | undefined;
  readonly slots: ReadonlyMap<number, readonly number[]>;
  readonly read: (station: IHumanLimbForm.IStation, radius: number) => number | null;
}

function prepareLineSlot(
  stations: readonly IHumanLimbForm.IStation[],
  radii: readonly number[],
  even: boolean | undefined,
  read: (station: IHumanLimbForm.IStation, radius: number) => number | null,
  on?: IHumanLimbForm.IStation["corner"] | "shoulder",
  leans?: boolean,
): ILineSlot {
  const places: number[] = [];
  const values: number[] = [];
  const indices: number[] = [];
  let corner: number | undefined;
  let shoulder: number | undefined;
  let acromion: number | undefined;
  let through: number | undefined;
  let lean: readonly [number, number] | undefined;
  stations.forEach((station, i) => {
    const own: number | null = read(station, radii[i]!);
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
    indices.push(i);
  });
  const slots: Map<number, number[]> = new Map();
  if (!even) {
    indices.forEach((stationIndex, k) => slots.set(stationIndex, [k]));
    return { places, values, corner, lean, shoulder, acromion, through, slots, read };
  }
  const split = shoulder ?? corner;
  const [first, ...rest]: number[] = split === undefined
    ? places
    : places.slice(0, split + 1);
  const mirroredPlaces: number[] = [
    ...rest.map((place) => 2 * first! - place).reverse(),
    ...places,
  ];
  const mirroredValues: number[] = [
    ...values.slice(1, rest.length + 1).reverse(),
    ...values,
  ];
  const offset: number = rest.length;
  indices.forEach((stationIndex, k) => {
    const targets: number[] = [offset + k];
    if (k >= 1 && k <= rest.length) targets.push(rest.length - k);
    slots.set(stationIndex, targets);
  });
  return {
    places: mirroredPlaces,
    values: mirroredValues,
    corner: corner === undefined ? undefined : corner + offset,
    lean: lean && [lean[0] + offset, lean[1]],
    shoulder: shoulder === undefined ? undefined : shoulder + offset,
    acromion: acromion === undefined ? undefined : acromion + offset,
    through: through === undefined ? undefined : through + offset,
    slots,
    read,
  };
}

/** Update only the knots affected by a chest trial and build the spline function. */
function buildLineSlot(
  slot: ILineSlot,
  touched: readonly (readonly [number, IHumanLimbForm.IStation, number])[],
): (place: number) => number {
  for (const [index, station, radius] of touched) {
    const targets = slot.slots.get(index);
    if (!targets) continue;
    const next: number = slot.read(station, radius)!;
    if (Object.is(slot.values[targets[0]!], next)) continue;
    for (const k of targets) slot.values[k] = next;
    slot.line = undefined;
  }
  slot.line ??= lineHumanStations(
    slot.places, slot.values, slot.corner, slot.lean, slot.shoulder, slot.acromion, slot.through,
  );
  return slot.line;
}

/** Update only the knots affected by a chest trial and evaluate the spline at `place`. */
function evaluateLineSlot(
  slot: ILineSlot,
  touched: readonly (readonly [number, IHumanLimbForm.IStation, number])[],
  place: number,
): number {
  return buildLineSlot(slot, touched)(place);
}

/**
 * Prepare a single-place chest sampler for a form whose bust lies between rib stations.
 * Precomputes untouched station knots once per outer round and only updates stations in the chest's neighbouring spans.
 */
function prepareChestSampler(
  stations: readonly IHumanLimbForm.IStation[],
  radii: readonly number[],
  even: boolean | undefined,
  ribs: number,
  relief: readonly number[],
  place: number,
  outline: shapeHumanLimb.ISkin["outline"],
  terms: shapeHumanLimb.ITerms | undefined,
): (station: IHumanLimbForm.IStation, radius: number) => Float64Array {
  let prevAnchor: number = -1;
  for (let i: number = ribs - 1; i >= 0; --i) {
    if (stations[i]!.section !== undefined) {
      prevAnchor = i;
      break;
    }
  }
  let nextAnchor: number = -1;
  for (let i: number = ribs + 1; i < stations.length; ++i) {
    if (stations[i]!.section !== undefined) {
      nextAnchor = i;
      break;
    }
  }
  const notch: number = stations.findIndex(({ level }) => level === "suprasternale");
  const hasSide: boolean = stations.some(({ side }) => side !== 0);
  const before = (
    { front, ratio, alone, median }: IHumanLimbForm.IStation,
    radius: number,
  ): number | null =>
    ((alone && alone !== "front") || median?.front === null
      ? null
      : (front + 2 * ratio / (1 + ratio)) * radius);
  const innerSlot: ILineSlot = prepareLineSlot(
    stations, radii, even,
    ({ ratio, alone, side }, r) => (alone && alone !== "side" ? null : (2 / (1 + ratio) + side) * r),
    undefined, true,
  );
  const outerSlot: ILineSlot | undefined = hasSide
    ? prepareLineSlot(
        stations, radii, even,
        ({ ratio, alone, side }, r) => (alone && alone !== "side" ? null : (2 / (1 + ratio) - side) * r),
        undefined, true,
      )
    : undefined;
  const aheadSlot: ILineSlot = prepareLineSlot(stations, radii, even, before, "front");
  let currentAhead: (at: number) => number = buildLineSlot(aheadSlot, []);
  const frontSlot: ILineSlot = prepareLineSlot(
    stations, radii, even,
    (station, r) => {
      if (station.median?.middle !== undefined) return station.median.middle;
      if (station.alone) return null;
      if (station.median?.front === null)
        return currentAhead(station.place) - 2 * r * station.ratio / (1 + station.ratio);
      return station.front * r;
    },
    "shoulder",
  );
  const squareSlot: ILineSlot = prepareLineSlot(stations, radii, even, (s) => (s.alone ? null : s.square));
  const squareAheadSlot: ILineSlot = prepareLineSlot(stations, radii, even, (s) => (s.alone ? null : (s.squareAhead ?? s.square)));
  const behindSlot: ILineSlot = prepareLineSlot(
    stations, radii, even,
    (s, r) => (s.alone === "side" || s.median?.behind === null ? null : (s.behind ?? 2 * s.ratio / (1 + s.ratio) - s.front) * r),
    "behind",
  );
  const lowerSpan: number = prevAnchor >= 0 ? stations[ribs]!.place - stations[prevAnchor]!.place : 0;
  const upperSpan: number = nextAnchor > ribs ? stations[nextAnchor]!.place - stations[ribs]!.place : 0;
  const notchSpan: number = notch > ribs ? stations[notch]!.place - stations[ribs]!.place : 0;

  const first = lowerSpan > 0 ? prevAnchor + 1 : ribs;
  const above = upperSpan > 0 ? nextAnchor : ribs + 1;
  const end = Math.max(above, notchSpan > 0 ? notch : ribs + 1);
  // Adjacent anchor spans and the fade up to the notch form one
  // contiguous interval. Reuse each tuple, including the ones shared
  // with the floating-front spline, throughout this outer round.
  type Change = [index: number, station: IHumanLimbForm.IStation, radius: number];
  const touched: Change[] = [];
  for (let j = first; j < end; ++j)
    touched.push([j, stations[j]!, radii[j]!]);
  let frontTouched = touched;
  for (let j = 0; j < stations.length; ++j) {
    if (j >= first && j < end) continue;
    const row = stations[j]!;
    if (row.alone || row.median?.front !== null || row.median.middle !== undefined) continue;
    if (frontTouched === touched) frontTouched = touched.slice();
    frontTouched.push([j, row, radii[j]!]);
  }

  return (station: IHumanLimbForm.IStation, radius: number): Float64Array => {
    const centre = touched[ribs - first]!;
    centre[1] = station;
    centre[2] = radius;
    for (let j = first; j < ribs; ++j)
      touched[j - first]![1] = betweenSections(stations[j]!, stations[prevAnchor]!, station, lowerSpan, relief[j]);
    for (let j = ribs + 1; j < above; ++j)
      touched[j - first]![1] = betweenSections(stations[j]!, station, stations[nextAnchor]!, upperSpan, relief[j]);
    if (notchSpan > 0) {
      // If the notch itself lies inside the upper anchor span its
      // corners change with this trial, just as in the full loft.
      const high = notch < above ? touched[notch - first]![1] : stations[notch]!;
      for (let j = ribs + 1; j < notch; ++j) {
        const current = j < above ? touched[j - first]![1] : stations[j]!;
        touched[j - first]![1] = aboveChest(current, station, high, notchSpan);
      }
    }
    const innerAt: number = evaluateLineSlot(innerSlot, touched, place);
    const breadthAt: number = outerSlot ? (innerAt + evaluateLineSlot(outerSlot, touched, place)) / 2 : innerAt;
    currentAhead = buildLineSlot(aheadSlot, touched);
    const aheadAt: number = currentAhead(place);
    const frontAt: number = evaluateLineSlot(frontSlot, frontTouched, place);
    const depthAt: number = aheadAt - frontAt;
    const squareAt: number = evaluateLineSlot(squareSlot, touched, place);
    const squareAheadAt: number = evaluateLineSlot(squareAheadSlot, touched, place);
    // A fixed back at the rib tape still moves between tapes when a neighbouring radius changes.
    const behindRaw: number = evaluateLineSlot(behindSlot, touched, place);
    return sampleStationDirect(
      outline,
      breadthAt,
      depthAt,
      behindRaw + frontAt,
      squareAt,
      squareAheadAt,
      terms,
    );
  };
}

/** One trial has five independent inputs, two active hulls and three sets of jaw supports. */
function prepareChestResponse(length: number) {
  const tape = () => ({ radial: new Float64Array(length), terms: undefined, value: 0 });
  const rays = () => Array.from({ length: 5 }, () => new Float64Array(length));
  const jaws = (columns: Float64Array[]) =>
    ({ columns, width: new Array<number>(5), depth: new Array<number>(5), crest: new Array<number>(5) });
  const columns = rays();
  return { ribs: jaws(columns), bare: jaws(columns), full: jaws(rays()), cageTape: tape(), fullTape: tape() };
}

/** Sample one unwalled, unclosed station knot directly from its axes, corners and cached swelling terms. */
function sampleStationDirect(
  outline: shapeHumanLimb.ISkin["outline"],
  breadth: number,
  depth: number,
  behind: number,
  square: number,
  squareAhead: number,
  terms: shapeHumanLimb.ITerms | undefined,
  radii: Float64Array = new Float64Array(HUMAN_TAPE_DIRECTIONS.length),
  gains?: {
    columns: Float64Array[]; scale: number; shift: number; back: number; followsDepth: boolean;
  },
): Float64Array {
  const response = { radius: 0, horizontal: 0 };
  const roundBack = gains ? outline(square, true, response) : outline(square);
  const roundFront = square === squareAhead ? roundBack
    : gains ? outline(squareAhead, true, response) : outline(squareAhead);
  const shared = square === squareAhead && depth === behind;
  // Moving the fitted centre changes the front and rear depths in
  // opposite directions. A fixed posterior wall has no depth term.
  const record = (front: boolean, i: number, j: number, corner: number) => {
    const { columns, scale, shift, back, followsDepth } = gains!;
    const horizontal = response.radius * response.horizontal / breadth;
    const vertical = response.radius * (1 - response.horizontal) / (front ? depth : behind);
    const move = (front ? shift : back) * vertical;
    columns[1]![j] = scale * (horizontal + move);
    columns[1]![i] = columns[1]![j]!;
    columns[2]![j] = scale * ((front || followsDepth ? vertical : 0) + move);
    columns[2]![i] = columns[2]![j]!;
    columns[front ? 4 : 3]![j] = corner / SQUARED;
    columns[front ? 4 : 3]![i] = columns[front ? 4 : 3]![j]!;
  };
  for (let d: number = 0; d <= 90; ++d) {
    const { cos, sin } = HUMAN_TAPE_DIRECTIONS[d]!;
    const x: number = cos / breadth;
    const first = roundFront(x, sin / depth);
    if (gains) record(true, d, 180 - d, first);
    const front: number = gains ? response.radius : first;
    radii[180 - d] = front;
    radii[d] = front;
    if (d > 0) {
      const second = shared ? first : roundBack(x, sin / behind);
      if (gains) record(false, 180 + d, 360 - d, second);
      const back: number = gains ? response.radius : second;
      radii[180 + d] = back;
      radii[360 - d] = back;
    }
  }
  if (terms) {
    const { starts, values } = terms;
    for (let d: number = 0; d < radii.length; ++d) {
      let r: number = radii[d]!;
      for (let k: number = starts[d]!; k < starts[d + 1]!; ++k) r += values[k]!;
      radii[d] = r;
    }
  }
  return radii;
}

/**
 * A section that was read at whole degrees, at any direction before the trunk.
 *
 * The search for a bust point reads the same ribs some thousand times between two degrees, and each reading of the skin itself goes
 * through every mark of the trunk. The quintic through the six rays around a direction stands within a millionth of a millimetre of it, for no mark
 * of the chest is narrower than some ten of these degrees.
 */
function readBetweenRays(radii: Float64Array): IHumanLimbSkin {
  const count: number = radii.length;
  return {
    middle: () => [0, 0],
    angular: (_, direction) => {
      const low = Math.floor(direction);
      const at = (off: number): number => radii[(low + off + count) % count]!;
      // Differentiate the actual six-point interpolant. The centred
      // differences give the coefficients of t(t²-1)(t²-4) and
      // t²(t²-1), with the lower whole degree at t = 0.
      const t = direction - low;
      const a = at(-2), b = at(-1), c = at(0), d = at(1), e = at(2), f = at(3);
      const second = b - 2 * c + d;
      const third = (e - a) / 2 - (d - b);
      const fourth = a - 4 * b + 6 * c - 4 * d + e;
      const fifth = f - 5 * e + 10 * d - 10 * c + 5 * b - a;
      const u = t * t;
      return (d - b) / 2 + second * t + third * (3 * u - 1) / 6 +
        fourth * t * (2 * u - 1) / 12 + fifth * (5 * u * u - 15 * u + 4) / 120;
    },
    radius: (_, direction) => {
      const low: number = Math.floor(direction);
      const part: number = direction - low;
      const at = (off: number): number => radii[(low + off + count) % count]!;
      if (part === 0) return at(0);
      const [a, b, c, d, e, f]: [number, number, number, number, number, number] =
        [part + 2, part + 1, part, part - 1, part - 2, part - 3];
      return -at(-2) * b * c * d * e * f / 120
        + at(-1) * a * c * d * e * f / 24
        - at(0) * a * b * d * e * f / 12
        + at(1) * a * b * c * e * f / 12
        - at(2) * a * b * c * d * f / 24
        + at(3) * a * b * c * d * e / 120;
    },
  };
}

/** The tape round the roundest ribs of a breadth and a depth, with the muscles beside them and two points before them. */
function tapeBox(
  [breadth, depth]: readonly [breadth: number, depth: number], width: number, place: number, muscles: readonly shapeHumanLimb.ILift[],
): number {
  const ellipse: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ cos, sin }) =>
    1 / AutoMovieGeometryMath.hypot(2 * cos / breadth, 2 * sin / depth));
  // What is taken off with its height is put on with the opposite one.
  const section: Float64Array = bareHumanRibs(ellipse, place, muscles.map(([swelling, height]) => [swelling, -height]));
  return tapeHumanPoints([
    ...HUMAN_TAPE_DIRECTIONS.map(({ cos, sin }, i): [number, number] => [section[i]! * cos, section[i]! * sin]),
    [width / 2, depth / 2],
    [-width / 2, depth / 2],
  ]);
}

/** How far a section reaches to one side. A muscle beside the axis can stand out farther than the skin on it. */
function reachSection(
  skin: IHumanLimbSkin,
  place: number,
  side: 0 | 180,
): number {
  return Math.max(
    ...ASIDE.map((off) => skin.radius(place, (side + off + 360) % 360) * HUMAN_TAPE_DIRECTIONS[(off + 360) % 360]!.cos),
  );
}

/**
 * Carry the proportion and the squareness of the sections straight over the stations between
 * two named ones, as the high hip between hip and waist or the ribs between waist and chest.
 * The person's own measures set both at the named sections. A station that kept those of the
 * form would put its girth into the breadth where its neighbours have it in the corners, and
 * the side would swell and fall between them.
 *
 * Over the chest nothing measures the squareness, so it runs on up to that at the notch, where the shoulder points and the
 * median lay the section. A chest whose corners ended at the next station would stand out of the back as a shelf.
 */
function interpolateIntermediateSections(
  stations: IHumanLimbForm.IStation[],
  relief?: readonly number[],
): void {
  let prior = -1;
  let chest = -1;
  let notch = -1;
  for (let i = 0; i < stations.length; ++i) {
    const row = stations[i]!;
    if (row.level === "suprasternale" && notch < 0) notch = i;
    if (row.section === undefined) continue;
    if (row.section === "chest" && chest < 0) chest = i;
    if (prior >= 0 && prior + 1 < i) {
      const from = stations[prior]!;
      const span = row.place - from.place;
      if (span > 0) for (let j = prior + 1; j < i; ++j)
        stations[j] = betweenSections(stations[j]!, from, row, span, relief?.[j]);
    }
    prior = i;
  }
  if (chest < 0 || notch <= chest + 1) return;
  const low = stations[chest]!;
  const high = stations[notch]!;
  const span = high.place - low.place;
  for (let j = chest + 1; j < notch; ++j)
    stations[j] = aboveChest(stations[j]!, low, high, span);
}

/** Share a rib's spare tape between its corners up to their common limit. */
function betweenSections(
  row: IHumanLimbForm.IStation, from: IHumanLimbForm.IStation, to: IHumanLimbForm.IStation,
  span: number, relief: number = 0,
): IHumanLimbForm.IStation {
  const t = (row.place - from.place) / span;
  const square = (1 - t) * from.square + t * to.square;
  const front = (1 - t) * (from.squareAhead ?? from.square) + t * (to.squareAhead ?? to.square);
  const more = Math.min(relief, HUMAN_SQUARE_LIMITS[1] - Math.max(square, front));
  return {
    ...row, ratio: (1 - t) * from.ratio + t * to.ratio, square: square + more,
    ...((from.squareAhead !== undefined || to.squareAhead !== undefined) && { squareAhead: front + more }),
  };
}

/** Fade both corners to the current notch without changing the section's ratio. */
function aboveChest(
  row: IHumanLimbForm.IStation, low: IHumanLimbForm.IStation, high: IHumanLimbForm.IStation, span: number,
): IHumanLimbForm.IStation {
  const t = (row.place - low.place) / span;
  return {
    ...row, square: (1 - t) * low.square + t * high.square,
    ...((low.squareAhead !== undefined || high.squareAhead !== undefined) && {
      squareAhead: (1 - t) * (low.squareAhead ?? low.square) + t * (high.squareAhead ?? high.square),
    }),
  };
}

/** Resolve compound tape names only for reported misses in the chosen fit. */
function findings(misses: readonly IMiss[]): Iterable<IMiss & { measure: string }> {
  const told = new Map<string, IMiss & { measure: string }>();
  for (const one of misses) {
    if (!(one.off > 1)) continue;
    const measure = typeof one.measure === "string" ? one.measure : Object.keys(one.measure).join(" with ");
    const key = `${measure} ${one.asked}`;
    if (one.off > (told.get(key)?.off ?? 0)) told.set(key, { ...one, measure });
  }
  return told.values();
}

function weigh(
  measure: IMiss["measure"],
  place: number,
  asked: number,
  drawn: number,
  tolerance: number,
  yields: boolean = false,
): IMiss {
  return {
    measure,
    place,
    asked,
    drawn,
    off: Math.abs(asked - drawn) / tolerance,
    yields,
  };
}

interface IState {
  readonly relief: readonly number[];
  readonly radii: readonly number[];
  readonly stations: readonly IHumanLimbForm.IStation[];
  /** Projection that the breasts had last, near which the next one is looked for. */
  readonly height: number;
  /** The section keeps its squareness, so its breadth and depth yield to the tape. */
  readonly held: readonly boolean[];
}

/** One measure against its skin. */
interface IMiss {
  readonly measure: string | IHumanLimbForm.IStation["girth"];
  readonly place: number;
  readonly asked: number;
  readonly drawn: number;
  /** Above 1 where they do not agree. */
  readonly off: number;
  /** The search does not wait for it. */
  readonly yields: boolean;
}
