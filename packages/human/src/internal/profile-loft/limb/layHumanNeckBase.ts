import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import { humanSuprasternaleForward } from "../../head/head-joints/humanSuprasternaleForward";
import { leanHumanNeckTape } from "../../measure-landmarks/leanHumanNeckTape";
import { placeHumanNeckTape } from "../../measure-landmarks/placeHumanNeckTape";
import type { IHumanChinFloor } from "../face/IHumanChinFloor";
import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import { HUMAN_SQUARE_LIMITS } from "./HUMAN_SQUARE_LIMITS";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbRest } from "./IHumanLimbRest";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { fitHumanNeckTapes } from "./fitHumanNeckTapes";
import { frameHumanLimb } from "./frameHumanLimb";
import { guideHumanTrunk } from "./guideHumanTrunk";
import { layHumanBack } from "./layHumanBack";
import { levelHumanSections } from "./levelHumanSections";
import { measureHumanLimb } from "./measureHumanLimb";
import { placeHumanHeight } from "./placeHumanHeight";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { runHumanNeckMeridian } from "./runHumanNeckMeridian";
import { squareHumanNeckTape } from "./squareHumanNeckTape";
import { tapeHumanNeckBase } from "./tapeHumanNeckBase";
import { tapeHumanPlane } from "./tapeHumanPlane";

/** Stations that carry the narrowing sides and the straight nape from the lower of their points up into the neck, and the curve of the back between two of the form's. */
const BETWEEN: readonly number[] = [0.25, 0.5, 0.75];

/**
 * How far the skin over the shoulder stays inside an ellipse half way from its side to the front and to the back, as shares of it. ESTIMATE:
 * 110 mm beside the median of a woman and 120 of a man the shoulder has fallen 5 and 4 mm at 20 mm behind its ridge, 27 and 22 at 40, and 10
 * and 8 at 20 mm before it, 38 and 34 at 40. The section through the notch has the same share: the middle of the collar bone then lies 21 and
 * 27 mm behind the notch, for 22.6 (6.3) and 26.1 (9.2) on standing women and men.
 */
const SHOULDER: { readonly ahead: number; readonly behind: number } = {
  ahead: 0.23,
  behind: 0.17,
};
/**
 * Bone-station offset above `max(cervicale, sideNeck)` where the trunk begins its
 * dive into the head (~5-6 mm on adults). ESTIMATE (all builds, sexes, ages):
 * stays strictly above the neck base ring while lowering the trunk dive out of the
 * submental chin floor so trunk and head share a clean neck-cylinder band.
 */
const NECK_TIP_ABOVE: number = 0.12;

/** Tapes that agree to half a millimetre are the same to a tailor. The trials take half of it, for they are fitted without the trunk below the chest. */
const TAPE: number = 0.25;
const ROUNDS: number = 12;
/** The throat passes the end of the floor under the chin this closely, in millimetres. */
const CHIN: number = 0.5;
/** Way between two sections that the tape round the neck reads, in bones. */
const STEP: number = 0.08;
/** Two stations that carry nothing of their own lie farther apart than this, in bones, about two millimetres. */
const APART: number = 0.02;
/** ESTIMATE: half the way between the side neck points is longer than the half breadth of the neck by this share of the neck's radius, 5 mm on a woman. */
const WIDER: number = 0.1;
/** ESTIMATE: no neck gives up more than half of its depth over its breadth to the chin. */
const FLATTEST: number = 0.5;
/** Derived from 0.1 mm skin accuracy: a hundredth of it places each neck landmark section to a micrometre. */
const LEVEL: number = 1e-3;
const SEARCHES: number = 60;
/** The trunk's front axis starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

/**
 * Lay the neck and its base through the person's own points.
 *
 * ESTIMATE: the straight throat and the straight nape stand for their slight curves.
 *
 * The nape runs from cervicale to its hollow behind the atlas and on in that line. There
 * the neck's own section has its back, in the proportion allowed by the collar and chin, and so its front. Its girth is the one with which a tape at
 * `placeHumanNeckTape`, square to the neck, has the person's length. The section stays where the head leaves the neck, however low the chin
 * hangs: lower down the sides would have to turn up from the shoulders within some 20 mm, in a corner. The throat runs straight up to it
 * from suprasternale. The sides rise from the shoulder points through the side neck points into that section as `runHumanNeckMeridian`
 * says, ever steeper and without a corner. Their breadth at the side neck points is the one with which the tape round the base has
 * the person's length. Down to the waist the back runs on as `layHumanBack` lays it.
 *
 * @param form Trunk whose stations name their levels. Without them it stays as it is.
 * @param way Points between which the places of the trunk are counted.
 * @param miss Told of a height that puts the points out of their order, whose form then stays as it is, and of a
 *   tape for which the base would be narrower than the neck or wider than a straight line to the shoulders. The base then has the
 *   nearest breadth. Told as well of a tape round the neck that no own section gives.
 * @param floor Floor under the chin, before whose end the throat may not meet it. Without one the neck knows of no chin.
 * @param earlier The neck as it was laid on the same person over another chest. Its sizes are tried first, for the chest hardly moves them.
 */
export function layHumanNeckBase(
  form: IHumanLimbForm, way: readonly AutoMovieVector3Tuple[], body: IHumanGirths & IPoints, miss?: HumanGirthMiss, floor?: IFloor, earlier?: IHumanLimbForm,
  backArc?: layHumanBack.IArc, effort?: layHumanNeckBase.IEffort,
  residuals?: (neck: number, base: number, block?: layHumanNeckBase.IBlock) => void,
  proposal?: readonly [size: number, wide: number],
): IHumanLimbForm {
  const [low, side, back] = (["suprasternale", "sideNeck", "cervicale"] as const)
    .map((level) => form.stations.findIndex((station) => station.level === level)) as [number, number, number];
  if (Math.min(low, side, back) < 1) return form;

  const bones: ReturnType<typeof frameHumanLimb> = frameHumanLimb(way, AHEAD);
  const find = (off: (place: number) => number): number | null =>
    AutoMovieGeometryIllinois.root(off, 1, way.length, LEVEL, SEARCHES);
  const notch: AutoMovieVector3Tuple =
    [
      0,
      body.suprasternaleHeight,
      body.cervicaleForward + humanSuprasternaleForward(body),
    ];
  const nape: AutoMovieVector3Tuple = [
    0,
    body.cervicaleHeight,
    body.cervicaleForward,
  ];
  // The neck and its base stand across the bones.
  const suprasternale: number | null = find((place) =>
    bones.ahead(notch, place),
  );
  const sideNeck: number | null = placeHumanHeight(
    way,
    body.sideNeckPointHeight,
  );
  const cervicale: number | null = find((place) => bones.ahead(nape, place));
  const chest: number = form.stations[low - 1]!.place;
  const tell = (
    measure: "suprasternaleHeight" | "sideNeckPointHeight" | "cervicaleHeight",
    place: number,
  ): IHumanLimbForm => {
    miss?.(measure, place, body[measure], bones(place).origin[1]);
    return form;
  };
  if (suprasternale === null || suprasternale <= chest)
    return tell("suprasternaleHeight", chest);
  if (sideNeck === null || sideNeck <= suprasternale)
    return tell("sideNeckPointHeight", suprasternale);
  // A horizontal or descending ridge cannot be inverted into widths at
  // successive heights. Use the measured notch as the lower end of both
  // drawings and retain the original joint in the skeleton.
  let baseHeight: number = body.acromialHeight;
  if (body.sideNeckPointHeight - baseHeight <= LEVEL) {
    if (body.sideNeckPointHeight - body.suprasternaleHeight <= LEVEL)
      return tell("sideNeckPointHeight", suprasternale);
    baseHeight = body.suprasternaleHeight;
    miss?.("acromialHeight", suprasternale, body.acromialHeight, baseHeight,
      "The shoulder must rise to the side neck point. Its outline starts at the height of the notch.");
  }
  const level: IHumanLimbForm.IReach["level"] = form.reach.level &&
    { ...form.reach.level, turned: suprasternale };
  const frame: ReturnType<typeof frameHumanLimb> = level
    ? levelHumanSections(bones, level)
    : bones;
  const [from, to]: [number, number] = [
    form.stations[low]!.place,
    form.stations[side]!.place,
  ];
  const rise = (place: number): number => suprasternale +
    (place -
    from) / (to -
    from) * (sideNeck -
    suprasternale);
  const last: IHumanLimbForm.IStation = form.stations[side - 1]!;
  const beside: number = rise(last.place);
  if (cervicale === null || cervicale <= beside)
    return tell("cervicaleHeight", beside);
  const [stem, ...rest]: IHumanLimbForm.IStation[] = form.stations.slice(back + 1).map((
    station,
  ) =>
    ({ ...station, place: station.place + cervicale - form.stations[back]!.place, ratio: station.ratio * (station.sex?.[body.sex] ?? 1) }));
  if (!stem || sideNeck >= stem.place)
    return tell("sideNeckPointHeight", stem?.place ?? cervicale);

  const before = (point: AutoMovieVector3Tuple, place: number): number => {
    const { origin, front } = frame(place);
    return AutoMovieGeometrySolidVector.dot(front, AutoMovieGeometrySolidVector.sub(point, origin));
  };
  /** Where a straight line meets the section of a place, before the bones. */
  const cross = (
    start: AutoMovieVector3Tuple,
    line: AutoMovieVector3Tuple,
    place: number,
  ): number =>
    before(
      AutoMovieGeometrySolidVector.add(
        start,
        AutoMovieGeometrySolidVector.scale(
          line,
          -frame.ahead(start, place) / AutoMovieGeometrySolidVector.dot(frame(place).along, line),
        ),
      ),
      place,
    );
  const radius: number = body.neckCircumference / (2 * Math.PI);
  const [root, middle] = way.slice(
    -2,
  ) as [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  const atlas: AutoMovieVector3Tuple = placeHumanNeckMiddle.atlas(root, middle);
  const hollow: AutoMovieVector3Tuple = leanHumanNeckTape.hollow(
    atlas,
    body.neckCircumference,
  );
  /** The straight way of the nape in the section of a place. */
  const behind = (place: number): number => cross(
    nape,
    AutoMovieGeometrySolidVector.sub(hollow, nape),
    place,
  );
  const levels: Readonly<Record<IHumanLimbForm.Level, number>> = {
    suprasternale,
    sideNeck,
    cervicale,
  };
  // The clavicle rises from the notch and the muscles of the neck run past the side
  // neck point. Carry their centres with those landmarks. Cervicale itself may lie
  // below the side points, so only the neck's own section bounds the upper interval.
  const high = form.stations[back + 1]!.place;
  const carry = (place: number): number => {
    if (place <= chest || place > high) return place;
    if (place < from)
      return chest +
      (place -
      chest) * (suprasternale -
      chest) / (from -
      chest);
    if (place <= to) return rise(place);
    return sideNeck + (place - to) * (stem.place - sideNeck) / (high - to);
  };
  const swellings: Record<string, IHumanLimbForm.ISwelling> = Object.fromEntries(Object.entries(form.swellings).map((
    [name, swelling],
  ) =>
    [name, { ...swelling, place: swelling.level ? levels[swelling.level] : carry(swelling.place) }]));
  // The trunk dives into the head strictly above the neck base ring (`cervicale` and `sideNeck`)
  // and well below `stem.place` so it does not project straight up into the submental chin floor.
  // It dives as deep as the head's root in the trunk, and on up to its end. A shallow end would lie along the skin of a narrower head and stand out of it.
  const { depth, over: dive, end } = HUMAN_HEAD_REACH;
  const tip: number = Math.min(stem.place, Math.max(cervicale, sideNeck) + NECK_TIP_ABOVE);
  const steps: number = (end - tip) / dive;
  const reach: IHumanLimbForm.IReach = {
    ...form.reach,
    level,
    tip,
    tipDepth: depth * steps * steps,
    to: end,
  };
  const waist: number | undefined = form.stations.find(
    ({ section }) => section === "waist",
  )?.place;
  /** Place of the highest section that the person's own breadth and depth of the chest lay. */
  const measured: number = form.stations.find(({ section }) => section === "chest")?.place ??
    chest;
  const spine: (place: number) => number | undefined = waist === undefined
    ? () => undefined
    : layHumanBack(frame, frame(waist).origin[1], nape, backArc?.measurements ?? body, backArc);
  // The line of the back is level at its farthest station and little steeper beside it. Where the stations lie far apart it would leave the
  // curve there and turn in an edge, so between each two the curve holds the back alone.
  const trunk: readonly IHumanLimbForm.IStation[] = [
    ...form.stations.slice(0, low),
    { ...form.stations[low]!, place: suprasternale },
  ];
  const spines: readonly IHumanLimbForm.IStation[] = trunk.slice(1).flatMap(
    (next, i) =>
      BETWEEN.flatMap((part) => {
        const place: number = trunk[i]!.place + part * (next.place - trunk[i]!.place);
        const curve: number | undefined = waist !== undefined && place > waist
          ? spine(place)
          : undefined;
        return curve === undefined
          ? []
          : [
              {
                place,
                girth: next.girth,
                ratio: next.ratio,
                square: next.square,
                side: next.side,
                front: next.front,
                alone: "behind" as const,
                median: { behind: curve },
              },
            ];
      }),
  );
  const lower: readonly IHumanLimbForm.IStation[] = form.stations.slice(0, low).map((
    station,
  ) => {
    const back: number | undefined = spine(station.place);
    if (back === undefined) return station;
    // No person measures the trunk between the chest and the shoulders, so there the front and the sides run straight on.
    return { ...station, ...(station.place > measured && { alone: "behind" as const }), median: { ...station.median, behind: back } };
  });
  // A fitted bust supplies its own pair of supports. Otherwise estimate the front
  // caliper positions from the back points already found for the horizontal tapes.
  const { girths, breast }: IHumanLimbMeasures = measureHumanLimb(form, body);
  const furrow = swellings.sternalFurrow;
  if (furrow?.tissue === "fold" && !breast && waist !== undefined && body.waistDepth && body.chestDepth && body.chestCircumference) {
    const project = (place: number, depth: number): AutoMovieVector3Tuple | undefined => {
      const behind = lower.find((s) => s.place === place)?.median?.behind;
      if (typeof behind !== "number") return undefined;
      const { origin, front } = frame(place);
      return [0, origin[1], origin[2] + front[2] * behind + depth];
    };
    const belly = project(waist, body.waistDepth);
    const ribs = project(measured, body.chestDepth);
    if (belly && ribs) swellings.sternalFurrow = guideHumanTrunk.sternum(
      furrow, belly, ribs, notch, body.chestCircumference / (2 * Math.PI), body.biacromialBreadth,
    );
  }
  const rear: number = behind(stem.place);
  // A receding nape widens both rear diagonals from cervicale
  // onwards. ESTIMATE: take the setback in neck radii off the
  // posterior fullness, up to the convex limit of the section.
  // Fit the stem with that same outline before reading either tape.
  const baseBack: number = behind(cervicale);
  const posterior = (square: number, back: number): number =>
    Math.max(HUMAN_SQUARE_LIMITS[0], square - Math.max(0, baseBack - back) / radius);
  // ESTIMATE: when the base tape leaves less than the usual flare,
  // carry more of the throat girth in depth. At equal girths allow
  // as much gain in proportion as the chin can take away. The chin
  // still bounds the depth, and both tapes still set the two radii.
  const flare = body.neckBaseCircumference / body.neckCircumference - 1;
  const shortfall = floor ? 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, WIDER, flare) : 0;
  const drop = body.cervicaleHeight - body.sideNeckPointHeight;
  const lowChin = layHumanNeckBase.chinDrop(body, floor);
  const proportion = stem.ratio * (1 + (1 - FLATTEST) * Math.max(shortfall, lowChin));
  // The neck's own section has its tape, so it stands before its base does.
  // Carry the settled radii across chin and neck-tape trials instead of fitting cold each time.
  let standRest: IHumanLimbRest | undefined;
  let neckRest: IHumanLimbRest | undefined;
  const stand = (neck: IHumanLimbForm.IStation): IHumanLimbTube["at"] => {
    const tube: IHumanLimbTube = prepareHumanLimbTube(
      {
        ...form,
        breast: undefined,
        swellings,
        stations: [
          ...form.stations.slice(0, back).filter(({ place }) => place < stem.place),
          neck,
          ...rest,
        ],
      },
      way,
      AHEAD,
      body,
      undefined,
      undefined,
      true,
      low,
      standRest,
    );
    standRest = tube.rest;
    if (effort) {
      effort.stands += 1;
      effort.rounds += tube.rest?.rounds ?? 0;
    }
    return tube.at;
  };

  /**
   * Draw the neck and its base round an own section of the neck.
   *
   * @param size Mean radius of that section.
   * @param asked Half the way between the side neck points.
   */
  const draw = (size: number, asked: number, prior?: IDrawn): IDrawn => {
    const share: number = size / radius;
    const sectionOf = (ratio: number): IHumanLimbForm.IStation => ({
      ...stem,
      square: posterior(stem.square, rear),
      squareAhead: stem.squareAhead ?? stem.square,
      girth: { neckCircumference: share },
      ratio,
      front: 2 * ratio / (1 + ratio) + rear / size,
      median: { behind: rear },
    });
    /**
     * The neck's own section in the proposed proportion, and its skin. Where its front would leave the chin no floor, the
     * girth goes to the sides until the throat passes the end of the shortest floor.
     */
    const clearChin = (): { readonly section: IHumanLimbForm.IStation; readonly own: IHumanLimbTube["at"] } => {
      const usual: IHumanLimbForm.IStation = sectionOf(proportion);
      const at: IHumanLimbTube["at"] = stand(usual);
      if (!floor) return { section: usual, own: at };
      const most: number = cross(notch, AutoMovieGeometrySolidVector.sub(floor.end, notch), stem.place);
      const past = (skin: IHumanLimbTube["at"]): number => before(skin(stem.place, 90), stem.place) -
        most;
      const overUsual: number = past(at);
      if (overUsual <= 0) return { section: usual, own: at };
      const least: number = FLATTEST * stem.ratio;
      // The neck depth at stem is proportional to 2 * ratio / (1 + ratio), so estimate the chin-clearing ratio in closed form first.
      const depthUsual: number = before(at(stem.place, 90), stem.place) - rear;
      const depthGoal: number = most - rear - CHIN / 2;
      let [lowRatio, highRatio]: [number, number] = [least, proportion];
      let cachedRatio: number = proportion;
      let cachedSkin: IHumanLimbTube["at"] = at;
      if (depthUsual > 0 && depthGoal > 0) {
        const shareDepth: number = (depthGoal / depthUsual) * (2 * proportion / (1 + proportion));
        if (shareDepth > 0 && shareDepth < 2) {
          const guess: number = Math.max(least, Math.min(proportion, shareDepth / (2 - shareDepth)));
          if (guess > least && guess < proportion) {
            const guessed: IHumanLimbTube["at"] = stand(sectionOf(guess));
            const missGuess: number = past(guessed) + CHIN / 2;
            if (Math.abs(missGuess) <= CHIN / 2) return { section: sectionOf(guess), own: guessed };
            cachedRatio = guess;
            cachedSkin = guessed;
            if (missGuess > 0) highRatio = guess;
            else lowRatio = guess;
          }
        }
      }
      // Keep the lower bound for an unbracketed throat and the final accepted reading.
      const flat: IHumanLimbTube["at"] = lowRatio === cachedRatio ? cachedSkin : stand(sectionOf(lowRatio));
      let last: number = lowRatio;
      let own: IHumanLimbTube["at"] = flat;
      const trial = (ratio: number): IHumanLimbTube["at"] => {
        if (ratio === proportion) return at;
        if (ratio === cachedRatio) return cachedSkin;
        if (ratio === lowRatio) return flat;
        if (ratio !== last) {
          last = ratio;
          own = stand(sectionOf(ratio));
        }
        return own;
      };
      const ratio = AutoMovieGeometryIllinois.root(
        (one) => past(trial(one)) + CHIN / 2, lowRatio, highRatio, CHIN / 2, ROUNDS,
      ) ?? least;
      return { section: sectionOf(ratio), own: trial(ratio) };
    };
    // The breadth column of the Jacobian keeps the root's own neck.
    // Only copies within this solve share the chin floor and chest.
    const read = (): IOwn => {
      const { section, own } = clearChin();
      return { section, neck: own(stem.place, 0)[0], fore: own(stem.place, 90) };
    };
    const measured = prior && Object.is(prior.size, size) ? prior.measured : read();
    const { section, neck, fore } = measured;
    const throat: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(fore, notch);
    /** The straight way of the throat in the section of a place. */
    const ahead = (place: number): number => cross(notch, throat, place);

    /** Share of the way from the neck's own section down to the shoulders. */
    const down = (place: number): number => (stem.place -
      place) /
      (stem.place -
      beside);
    /**
     * Where a section is broadest. At the shoulders that is between the person's shoulder points, and at the neck half way
     * between the throat and the nape. A depth of the form behind the notch would take the shoulders back with it.
     */
    const centre = (place: number): number => {
      const part: number = Math.min(1, Math.max(0, down(place)));
      return part * cross([0, body.suprasternaleHeight, humanAcromionForward(body)], [0, 1, 0], place)
        + (1 - part) * (ahead(place) + behind(place)) / 2;
    };

    // A low jaw can extend through the anterior collar. Intersect
    // the line from cervicale to the throat with the side neck level.
    // The widest support of a sloping section lies ahead of its centre.
    // ESTIMATE: carry the centre back twice the excess at that level,
    // never farther back than cervicale. Start the turn one quarter of
    // the way from the notch to the last station below the ridge.
    const retreat = (): number => {
      if (!floor || !lowChin) return 0;
      const axis = frame(sideNeck);
      const forward = axis.origin[2] + axis.front[2] * centre(sideNeck);
      const depth = forward - nape[2];
      if (depth <= 0) return 0;
      const corner = placeHumanNeckTape(floor, [notch, fore], [nape, [0, body.sideNeckPointHeight, forward]]);
      const height = nape[1] - corner[1];
      if (height <= 0) return 0;
      const excess = depth - drop * (corner[2] - nape[2]) / height;
      return lowChin * Math.min(depth, 2 * Math.max(0, excess));
    };
    const offset = retreat();
    const turnFrom = suprasternale + (beside - suprasternale) / 4;
    const middleOf = (place: number): number => offset === 0 ? centre(place) :
      centre(place) - offset * AutoMovieGeometryUnitStepOperations.smoothstepBetween(turnFrom, sideNeck, place) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(stem.place, sideNeck, place);

    /** Height of the side of a section. */
    const heightOf = (place: number): number => {
      const { origin, front } = frame(place);
      return origin[1] + front[1] * middleOf(place);
    };
    // The sides are one line from the acromion through the side neck points into the neck. Below the acromion the arm carries the skin on.
    const outline = runHumanNeckMeridian(
      { shoulder: body.biacromialBreadth / 2, base: asked, neck },
      { shoulder: baseHeight, base: body.sideNeckPointHeight, neck: Math.max(heightOf(stem.place), body.sideNeckPointHeight + LEVEL) },
      body.trapeziusSlope,
    );
    const { most, base: wide } = outline;
    if (prior && prior.measured === measured && Object.is(prior.wide, wide)) return prior;

    // The breastbone and the throat meet in a bend. Halfway to the next station the throat is straight again.
    const over: number = (suprasternale +
      rise(form.stations[low + 1]!.place)) /
      2;
    const bend: IHumanLimbForm.IStation = {
      ...form.stations[low + 1]!,
      place: over,
      alone: "front",
      median: { front: ahead(over), behind: null, middle: middleOf(over) },
    };
    /** Place of the section whose sides are the side neck points. It leans, so its bone lies at another height. */
    // One section can hold both side neck points and cervicale. Keep
    // the bend of the nape on it and use its width for the neck base.
    const shared: boolean = Math.abs(heightOf(cervicale) - body.sideNeckPointHeight) <= LEVEL;
    const ridge: number = shared
      ? cervicale
      : AutoMovieGeometryIllinois.root((place) => heightOf(place) - body.sideNeckPointHeight, beside, stem.place, LEVEL, SEARCHES) ?? sideNeck;
    /** Half breadth of the section of a place. The sections lean across the outline, so its height is that of the side. */
    const breadthOf = (place: number): number => outline.at(heightOf(place));
    const sideOf = (
      girth: number,
      breadth: number,
    ): Pick<IHumanLimbForm.IStation, "ratio" | "beside"> =>
      ({ ratio: girth / Math.PI / breadth - 1, beside: breadth });
    // The shoulder points need not lie at the height of the notch.
    const acromion: number | null = find(
      (place) => heightOf(place) - baseHeight,
    );
    // A level shoulder can put the acromion in the section of the
    // notch or of a collar bone. That section already carries its width.
    // Two width knots in one plane would give the spline a zero span.
    const shoulderLevels: number[] = form.stations.slice(low, side).map(({ place }) => rise(place));
    const edge: readonly IHumanLimbForm.IStation[] = acromion === null || acromion <= chest || acromion >= beside
      || shoulderLevels.some((place) => Math.abs(heightOf(place) - baseHeight) <= LEVEL)
      ? []
      : [
          {
            ...form.stations[low]!,
            level: undefined,
            place: acromion,
            alone: "side",
            ...sideOf(girths[low]!, body.biacromialBreadth / 2),
          },
        ];
    // When the chin lies below the plane of the collar the two
    // tapes cross. Widening the shoulders alone then widens the
    // neck tape as well. The free part of the base is at the back.
    // ESTIMATE: allow the posterior diagonal to fill out by the
    // depth of the crossing, in units of the posterior half-depth.
    // Keep the three measured points and the anterior arc fixed.
    const fill = (): number => {
      if (!floor) return 0;
      const { origin, front } = frame(ridge);
      const middle: AutoMovieVector3Tuple = [0, body.sideNeckPointHeight, origin[2] + front[2] * middleOf(ridge)];
      const [, up, depth] = AutoMovieGeometrySolidVector.sub(middle, nape);
      if (depth <= 0) return 0;
      const corner = placeHumanNeckTape(floor, [notch, fore], [nape, middle]);
      const [, height, forward] = AutoMovieGeometrySolidVector.sub(corner, nape);
      return Math.max(0, (up * forward - depth * height) / (up * up + depth * depth));
    };
    const full = fill();
    const bottom = Math.min(ridge, cervicale);
    const top = Math.max(ridge, cervicale);
    /** How much a section stays inside an ellipse before and behind the ridge of the shoulder. The neck itself is round. */
    const hollowOut = (
      place: number,
      breadth: number,
      square: number,
      behindSquare: number = square,
    ): Pick<IHumanLimbForm.IStation, "square" | "squareAhead"> => {
      const part: number = Math.max(0, 1 - neck * neck / (breadth * breadth));
      const back = behindSquare - part * SHOULDER.behind;
      const collar = full === 0 ? 0 : full *
        AutoMovieGeometryUnitStepOperations.smoothstepBetween(suprasternale, bottom, place) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(stem.place, top, place);
      return {
        square: collar === 0 ? back : Math.min(HUMAN_SQUARE_LIMITS[1], back + collar),
        squareAhead: square - part * SHOULDER.ahead,
      };
    };
    const shape = (): IHumanLimbForm => {
      const narrow = (
        station: Omit<IHumanLimbForm.IStation, "girth" | "ratio" | "side">,
      ): IHumanLimbForm.IStation => {
        const { place } = station;
        // The side neck points stand on the ridge to the last digit, however its place was found.
        const breadth: number = place === ridge ? wide : breadthOf(place);
        const back = place < cervicale ? (spine(place) ?? null) : behind(place);
        const square: number = place > cervicale && back !== null ? posterior(station.square, back) : station.square;
        const [front, middle]: [number, number] = [
          ahead(place),
          middleOf(place),
        ];
        return {
          ...station,
          girth: { neckCircumference: share },
          ratio: 2 * size / breadth - 1,
          ...hollowOut(place, breadth, station.square, square),
          side: 0,
          median: {
            front,
            middle,
            behind: back,
          },
        };
      };
      const { square, front: start } = form.stations[side]!;
      // The nape is straight from cervicale on, which lies below the side neck points on some people.
      // No two stations stand for one place.
      const between: readonly number[] = BETWEEN.map((part) => bottom + part * (stem.place - bottom)).filter(
        (place) => [ridge, cervicale].every((other) => Math.abs(place - other) > APART),
      );
      const lowBreadth: number = breadthOf(suprasternale);
      return {
        ...form,
        shoulder: { half: wide, turn: outline.turn, ...(baseHeight !== body.acromialHeight && { base: baseHeight }) },
        // The dive counts in radii of the trunk's end, and the depth in those of the person's neck.
        swellings, reach: { ...reach, tipDepth: reach.tipDepth! / share },
        stations: [
          ...lower,
          ...edge, ...spines,
          { ...form.stations[low]!, place: suprasternale, ...sideOf(girths[low]!, lowBreadth), corner: "front" as const, ...hollowOut(suprasternale, lowBreadth, 0), median: { front: before(notch, suprasternale), middle: middleOf(suprasternale), behind: spine(suprasternale) } },
          bend,
          ...form.stations.slice(low + 1, side).map((station, i) => {
            const place: number = rise(station.place);
            const [front, middle]: [number, number] = [ahead(place), middleOf(place)];
            const breadth: number = breadthOf(place);
            return { ...station, place, ...sideOf(girths[low + 1 + i]!, breadth), ...hollowOut(place, breadth, 0), median: { front, middle, behind: spine(place) ?? null } };
          }),
          ...(shared ? [] : [narrow({ ...form.stations[side]!, place: ridge })]),
          ...between.map((place) => narrow({ place, square, front: start })),
          narrow({ ...form.stations[back]!, place: cervicale, corner: "behind", ...(shared && { also: "sideNeck" as const }) }),
          // Over its own section the neck runs straight on.
          section, ...rest.map(narrow),
        ].sort((a, b) => a.place - b.place),
      };
    };
    const laid: IHumanLimbForm = shape();
    // Behind the jaw the skin of the head goes on where the trunk dives, so the tapes are read on a neck without its dive.
    const skin: IHumanLimbTube = prepareHumanLimbTube(
      { ...laid, breast: undefined, reach: { ...reach, tipDepth: 0 } },
      way,
      AHEAD,
      body,
      undefined,
      undefined,
      true,
      laid.stations.findIndex(({ place }) => place >= suprasternale),
      neckRest,
    );
    neckRest = skin.rest;
    if (effort) {
      effort.skins += 1;
      effort.rounds += skin.rest?.rounds ?? 0;
    }
    const base: ReturnType<typeof tapeHumanNeckBase> = tapeHumanNeckBase(
      skin.at,
      {
        cervicale,
        sideNeck: body.sideNeckPointHeight,
        low: suprasternale,
        high: stem.place,
      },
    );
    const point: AutoMovieVector3Tuple = floor
      ? placeHumanNeckTape(floor, [notch, fore], [base.back, base.middle])
      : fore;
    let missing: number | undefined;
    // The throat lies above the notch. A steep cut can still
    // reach the nape almost at the atlas on the opposite side.
    const cut = tapeHumanPlane.over(skin, suprasternale, end, STEP);
    const girth = squareHumanNeckTape(
      (normal, motion) => cut({ point, normal }, (turn) => {
        missing ??= turn;
      }, motion),
      leanHumanNeckTape(point, atlas, body.neckCircumference),
      true,
    );
    // The side neck landmark has fixed height but its fore-aft
    // position moves with the throat. Carry its measured secant on
    // the same free steps as the two neck tapes.
    let depthRate: readonly [number, number] = [0, 0];
    if (prior && prior.end === 0 && prior.base !== null && base.girth !== null) {
      const [dr, dw] = prior.depthRate;
      const x = size - prior.size, y = wide - prior.wide;
      const length = x * x + y * y;
      const change = base.middle[2] - prior.middle[2] - dr * x - dw * y;
      depthRate = length < 1e-6 ? prior.depthRate : [dr + change * x / length, dw + change * y / length];
    }
    return {
      laid,
      measured,
      limited: outline.limited,
      depthRate,
      size,
      wide,
      ridge,
      end: wide <= neck ? -1 : wide >= most ? 1 : 0,
      girth,
      base: base.girth,
      missing,
      baseMissing: base.missing,
      point,
      back: base.back,
      middle: base.middle,
    };
  };
  const { girth: { neckCircumference: share }, ratio }: Pick<IHumanLimbForm.IStation, "girth" | "ratio"> =
    earlier?.stations.find(({ level, also }) => level === "sideNeck" || also === "sideNeck") ??
      { girth: { neckCircumference: 1 }, ratio: 2 / (1 + WIDER) - 1 };
  const fit = fitHumanNeckTapes<IDrawn>(
    draw,
    body,
    radius,
    proposal ?? [share! * radius, 2 * share! * radius / (1 + ratio)],
    TAPE,
    ROUNDS,
  );
  const drawn: IDrawn = fit.drawn;
  if (drawn.limited !== undefined)
    miss?.("trapeziusSlope", drawn.ridge, body.trapeziusSlope!, drawn.limited,
      "A convex shoulder shares the tangent of the neck.", "degrees");
  residuals?.(
    drawn.girth === null ? Infinity : Math.abs(drawn.girth - body.neckCircumference) / TAPE,
    drawn.base === null ? Infinity : Math.abs(drawn.base - body.neckBaseCircumference) / TAPE,
    drawn.girth === null || drawn.base === null || drawn.end !== 0 ? undefined : {
      size: drawn.size, wide: drawn.wide, slopes: fit.slopes, depthRate: drawn.depthRate,
      girth: drawn.girth - body.neckCircumference,
      base: drawn.base - body.neckBaseCircumference,
    },
  );
  const detail = (): string => `Trial ${fit.selected}/${fit.trials} (${fit.stop}), radius ${drawn.size}, half breadth ${drawn.wide} mm`
    + ` (${drawn.end < 0 ? "neck" : drawn.end > 0 ? "shoulders" : "free"}). Throat ${drawn.point}, back ${drawn.back}, middle ${drawn.middle} mm.`;
  if (drawn.girth === null) miss?.missing?.("neckCircumference", stem.place, body.neckCircumference,
    `No closed section. First missing direction ${drawn.missing} degrees.`);
  else if (Math.abs(drawn.girth - body.neckCircumference) > TAPE)
    miss?.("neckCircumference", stem.place, body.neckCircumference, drawn.girth, detail());
  if (drawn.base === null) miss?.missing?.("neckBaseCircumference", drawn.ridge, body.neckBaseCircumference,
    `No neck base at ${drawn.baseMissing} degrees.`);
  else if (Math.abs(drawn.base - body.neckBaseCircumference) > TAPE)
    miss?.("neckBaseCircumference", drawn.ridge, body.neckBaseCircumference, drawn.base, detail());
  return drawn.laid;
}

export namespace layHumanNeckBase {
  /** Signed tape residuals in mm at a free side-neck section. */
  export interface IBlock {
    readonly depthRate: readonly [number, number];
    readonly size: number;
    readonly wide: number;
    readonly girth: number;
    readonly base: number;
    readonly slopes: readonly [readonly [number, number], readonly [number, number]];
  }

  /**
   * How far the shortest chin floor descends below the side neck points.
   * ESTIMATE: the neck uses its full depth and posterior reach after a
   * drop equal to the fall of the collar from cervicale to the side.
   */
  export function chinDrop(body: Pick<IPoints, "cervicaleHeight" | "sideNeckPointHeight">, floor?: IFloor): number {
    const fall = body.cervicaleHeight - body.sideNeckPointHeight;
    return floor && fall > 0 ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, fall, body.sideNeckPointHeight - floor.end[1]) : 0;
  }

  export interface IEffort {
    stands: number;
    skins: number;
    rounds: number;
  }
}

type IFloor = Pick<IHumanChinFloor, "way" | "end">;

/** Sex, stature and shoulder points of the person, heights of the neck base and the place of its back point ahead of the ankles, in millimetres. */
type IPoints = Pick<IAutoMovieHumanBodyMeasures,
  "sex" | "stature" | "acromialHeight" | "biacromialBreadth" | "cervicaleHeight" | "cervicaleForward" | "sideNeckPointHeight" | "suprasternaleHeight">
  & Partial<Pick<IAutoMovieHumanBodyMeasures, "backNeckToWaist" | "waistHeight">>;

/** The section before any base width is applied. */
interface IOwn {
  readonly section: IHumanLimbForm.IStation;
  readonly neck: number;
  readonly fore: AutoMovieVector3Tuple;
}

/** A neck drawn round one own section. */
interface IDrawn {
  readonly limited?: number;
  readonly depthRate: readonly [number, number];
  readonly measured: IOwn;
  readonly point: AutoMovieVector3Tuple;
  readonly back: AutoMovieVector3Tuple;
  readonly middle: AutoMovieVector3Tuple;
  readonly laid: IHumanLimbForm;
  /** Mean radius of the neck's own section. */
  readonly size: number;
  /** Half the way between both side neck points. */
  readonly wide: number;
  /** Whether the base is as narrow as the neck, -1, or as wide as the shoulders, 1. */
  readonly end: -1 | 0 | 1;
  /** Place of the side neck points. */
  readonly ridge: number;
  /** Tapes round the neck and round its base. */
  readonly girth: number | null;
  readonly base: number | null;
  readonly missing?: number;
  readonly baseMissing?: number;
}
