import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometrySolidVector as V,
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
import { HUMAN_SHOULDER_TURN } from "./HUMAN_SHOULDER_TURN";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { fitHumanNeckTapes } from "./fitHumanNeckTapes";
import { frameHumanLimb } from "./frameHumanLimb";
import { layHumanBack } from "./layHumanBack";
import { levelHumanSections } from "./levelHumanSections";
import { lineHumanShoulder } from "./lineHumanShoulder";
import { measureHumanLimb } from "./measureHumanLimb";
import { placeHumanHeight } from "./placeHumanHeight";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { squareHumanNeckTape } from "./squareHumanNeckTape";
import { tapeHumanNeckBase } from "./tapeHumanNeckBase";
import { tapeHumanPlane } from "./tapeHumanPlane";

/** Stations that carry the narrowing sides and the straight nape from the lower of their points up into the neck, and the curve of the back between two of the form's. */
const BETWEEN: readonly number[] = [0.25, 0.5, 0.75];

/**
 * How far the skin over the shoulder stays inside an ellipse half way from its side to the front and to the back, as shares of it. ESTIMATE:
 * 110 mm beside the median of a woman and 120 of a man the shoulder has fallen 5 and 4 mm at 20 mm behind its ridge, 27 and 22 at 40, and 10
 * and 8 at 20 mm before it, 38 and 34 at 40.
 */
const SHOULDER: { readonly ahead: number; readonly behind: number } = {
  ahead: 0.23,
  behind: 0.17,
};

/** Tapes that agree to half a millimetre are the same to a tailor. The trials take half of it, for they are fitted without the trunk below the chest. */
const TAPE: number = 0.25;
const ROUNDS: number = 12;
/** The throat passes the end of the floor under the chin this closely, in millimetres. */
const CHIN: number = 0.5;
/** The sides turn into the neck over this share of the way to its own section at least. */
const LEAST: number = 0.25;
/** Way between two sections that the tape round the neck reads, in bones. */
const STEP: number = 0.08;
/** Two stations that carry nothing of their own lie farther apart than this, in bones, about two millimetres. */
const APART: number = 0.02;
/** ESTIMATE: half the way between the side neck points is longer than the half breadth of the neck by this share of the neck's radius, 5 mm on a woman. */
const WIDER: number = 0.1;
/** Way over which the slope at the side neck point is read, in bones. */
const SLOPE: number = 1e-3;
/** ESTIMATE: no neck gives up more than half of its depth over its breadth to the chin. */
const FLATTEST: number = 0.5;
/** A place is found to this distance of its section, in millimetres. */
const LEVEL: number = 1e-6;
const SEARCHES: number = 60;
/** The trunk's front axis starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

/**
 * Lay the neck and its base through the person's own points.
 *
 * ESTIMATE: the straight throat and the straight nape stand for their slight curves.
 *
 * The nape runs from cervicale to its hollow behind the atlas and on in that line. There
 * the neck's own section has its back, in the proportion of the form, and so its front. Its girth is the one with which a tape at
 * `placeHumanNeckTape`, square to the neck, has the person's length. The section stays where the head leaves the neck, however low the chin
 * hangs: lower down the sides would have to turn up from the shoulders within some 20 mm, in a corner. The throat runs straight up to it
 * from suprasternale. The sides rise from the shoulder points to the side of the neck as `lineHumanShoulder` says. Then they turn up into
 * that section, ever steeper and without a corner. Their breadth at the side neck points is the one with which the tape round the base has
 * the person's length. Down to the waist the back runs on as `layHumanBack` lays it.
 *
 * @param form Trunk whose stations name their levels. Without them it stays as it is.
 * @param way Points between which the places of the trunk are counted.
 * @param miss Told of a height that puts the points out of their order, whose form then stays as it is, and of a
 *   tape for which the base would be narrower than the neck or wider than the shoulders. The base then has the
 *   nearest breadth. Told as well of a tape round the neck that no own section gives.
 * @param floor Floor under the chin, before whose end the throat may not meet it. Without one the neck knows of no chin.
 * @param earlier The neck as it was laid on the same person over another chest. Its sizes are tried first, for the chest hardly moves them.
 */
export function layHumanNeckBase(
  form: IHumanLimbForm, way: readonly AutoMovieVector3Tuple[], body: IHumanGirths & IPoints, miss?: HumanGirthMiss, floor?: IFloor, earlier?: IHumanLimbForm,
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
    return V.dot(front, V.sub(point, origin));
  };
  /** Where a straight line meets the section of a place, before the bones. */
  const cross = (
    start: AutoMovieVector3Tuple,
    line: AutoMovieVector3Tuple,
    place: number,
  ): number =>
    before(
      V.add(
        start,
        V.scale(
          line,
          -frame.ahead(start, place) / V.dot(frame(place).along, line),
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
    V.sub(hollow, nape),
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
  const swellings: IHumanLimbForm["swellings"] = Object.fromEntries(Object.entries(form.swellings).map((
    [name, swelling],
  ) =>
    [name, { ...swelling, place: swelling.level ? levels[swelling.level] : carry(swelling.place) }]));
  // The person's neck girth is that of the trunk's own skin, so the trunk dives into the head above it alone, and only behind the
  // jaw. Where the neck is taped, the join would run round it as a ledge.
  // It dives as deep as the head's root in the trunk, and on up to its end. A shallow end would lie along the skin of a narrower head and stand out of it.
  const { depth, over: dive, end } = HUMAN_HEAD_REACH;
  const steps: number = (end - stem.place) / dive;
  const reach: IHumanLimbForm.IReach = {
    ...form.reach,
    level,
    tip: stem.place,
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
    : layHumanBack(frame, frame(waist).origin[1], nape, body);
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
  const rear: number = behind(stem.place);
  const { girths }: IHumanLimbMeasures = measureHumanLimb(form, body);
  // The neck's own section has its tape, so it stands before its base does.
  const stand = (neck: IHumanLimbForm.IStation): IHumanLimbTube["at"] => prepareHumanLimbTube(
    {
      ...form,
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
    low - 1,
  ).at;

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
      girth: { neckCircumference: share },
      ratio,
      front: 2 * ratio / (1 + ratio) + rear / size,
      median: { behind: rear },
    });
    /**
     * The neck's own section in the proportion of the form, and its skin. Where its front would leave the chin no floor, the
     * girth goes to the sides until the throat passes the end of the shortest floor.
     */
    const clearChin = (): { readonly section: IHumanLimbForm.IStation; readonly own: IHumanLimbTube["at"] } => {
      const usual: IHumanLimbForm.IStation = sectionOf(stem.ratio);
      const at: IHumanLimbTube["at"] = stand(usual);
      if (!floor) return { section: usual, own: at };
      const most: number = cross(notch, V.sub(floor.end, notch), stem.place);
      const past = (skin: IHumanLimbTube["at"]): number => before(skin(stem.place, 90), stem.place) -
        most;
      if (past(at) <= 0) return { section: usual, own: at };
      // The upper bound has just been fitted. Keep the other bound
      // for an unbracketed throat and the final accepted reading.
      const least = FLATTEST * stem.ratio;
      const flat = stand(sectionOf(least));
      let last: number = least;
      let own = flat;
      const trial = (ratio: number): IHumanLimbTube["at"] => {
        if (ratio === stem.ratio) return at;
        if (ratio === least) return flat;
        if (ratio !== last) {
          last = ratio;
          own = stand(sectionOf(ratio));
        }
        return own;
      };
      const ratio = AutoMovieGeometryIllinois.root(
        (one) => past(trial(one)) + CHIN / 2, least, stem.ratio, CHIN / 2, ROUNDS,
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
    const most: number = body.biacromialBreadth / 2;
    const wide: number = Math.max(neck, Math.min(most, asked));
    if (prior && prior.measured === measured && Object.is(prior.wide, wide)) return prior;
    const throat: AutoMovieVector3Tuple = V.sub(fore, notch);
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
    const middleOf = (place: number): number => {
      const part: number = Math.min(1, Math.max(0, down(place)));
      return part * cross([0, body.suprasternaleHeight, humanAcromionForward(body)], [0, 1, 0], place)
        + (1 - part) * (ahead(place) + behind(place)) / 2;
    };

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
    /** Height of the side of a section. */
    const heightOf = (place: number): number => {
      const { origin, front } = frame(place);
      return origin[1] + front[1] * middleOf(place);
    };
    /** Place of the section whose sides are the side neck points. It leans, so its bone lies at another height. */
    // One section can hold both side neck points and cervicale. Keep
    // the bend of the nape on it and use its width for the neck base.
    const shared: boolean = Math.abs(heightOf(cervicale) - body.sideNeckPointHeight) <= LEVEL;
    const ridge: number = shared
      ? cervicale
      : AutoMovieGeometryIllinois.root((place) => heightOf(place) - body.sideNeckPointHeight, beside, stem.place, LEVEL, SEARCHES) ?? sideNeck;
    /**
     * Half breadth of the shoulders at a place. Their upper line falls from the side neck point to the skin over the acromion as
     * `lineHumanShoulder` says, and below the acromion the arm carries the skin on. The sections lean across it, so one beside a flatter end
     * would stand out over the side neck point behind its middle, and the tape round the base would run over it.
     *
     * @param side Half the way between both side neck points.
     * @param turn How steeply the line ends there, against its mean.
     */
    const breadthOf = (place: number, side: number, turn: number): number => {
      const part: number = Math.max(0, heightOf(place) - baseHeight) /
        (body.sideNeckPointHeight - baseHeight);
      return body.biacromialBreadth / 2 +
        lineHumanShoulder(part, turn) * (side -
        body.biacromialBreadth / 2);
    };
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
    /** How much a section stays inside an ellipse before and behind the ridge of the shoulder. The neck itself is round. */
    const hollowOut = (
      breadth: number,
      square: number,
    ): Pick<IHumanLimbForm.IStation, "square" | "squareAhead"> => {
      const part: number = Math.max(0, 1 - neck * neck / (breadth * breadth));
      return {
        square: square - part * SHOULDER.behind,
        squareAhead: square - part * SHOULDER.ahead,
      };
    };
    /** @param wide Half the way between both side neck points. */
    const shape = (wide: number): IHumanLimbForm => {
      const mean: number = (breadthOf(ridge - SLOPE, wide, 1) - wide) / SLOPE;
      // Over a neck that is much narrower than its base the line ends flatter, for the sides have to turn up all the way to the neck. A cubic
      // that ends level turns no other way back where it starts with half as much again as its mean.
      const turn: number = Math.min(
        1,
        Math.max(
          HUMAN_SHOULDER_TURN,
          mean > 0 ? 1.5 * (wide - neck) / (stem.place - ridge) / mean : 1,
        ),
      );
      /** How much the sides narrow over one bone where the line of the shoulders ends. */
      const slope: number = turn * mean;
      /**
       * Way over which the sides turn up into the neck. A cubic takes the line of the shoulders over at the side neck point and ends level
       * on the neck. Where that line would cross the way to the neck in less than a third of the span, a longer turn would begin with a corner.
       */
      const span: number = Math.max(
        LEAST * (stem.place - ridge),
        slope > 0 ? Math.min(stem.place - ridge, 3 * (wide - neck) / slope) : stem.place - ridge,
      );
      const lead: number = Math.min(3 * (wide - neck), span * slope);
      const narrow = (
        station: Omit<IHumanLimbForm.IStation, "girth" | "ratio" | "side">,
      ): IHumanLimbForm.IStation => {
        const { place } = station;
        const on: number = Math.min(1, (place - ridge) / span);
        const breadth: number = on < 0
          ? breadthOf(place, wide, turn)
          : neck + (1 - on) * (1 - on) * ((1 + 2 * on) * (wide - neck) - on * lead);
        const [front, middle]: [number, number] = [
          ahead(place),
          middleOf(place),
        ];
        return {
          ...station,
          girth: { neckCircumference: share },
          ratio: 2 * size / breadth - 1,
          ...hollowOut(breadth, station.square),
          side: 0,
          median: {
            front,
            middle,
            behind: place < cervicale ? (spine(place) ?? null) : behind(place),
          },
        };
      };
      const { square, front: start } = form.stations[side]!;
      // The nape is straight from cervicale on, which lies below the side neck points on some people.
      const bottom: number = Math.min(ridge, cervicale);
      // A turn that ends under the neck's own section ends in a station. No two stations stand for one place.
      const free = (place: number, others: readonly number[]): boolean => others.every(
        (other) => Math.abs(place - other) > APART,
      );
      const turned: readonly number[] = [ridge + span].filter((place) =>
        free(place, [ridge, cervicale, stem.place]),
      );
      const between: readonly number[] = BETWEEN.map((part) => bottom + part * (stem.place - bottom)).filter(
        (place) => free(place, [ridge, cervicale, ...turned]),
      );
      return {
        ...form,
        shoulder: { half: wide, turn, ...(baseHeight !== body.acromialHeight && { base: baseHeight }) },
        // The dive counts in radii of the trunk's end, and the depth in those of the person's neck.
        swellings, reach: { ...reach, tipDepth: reach.tipDepth! / share },
        stations: [
          ...lower,
          ...edge, ...spines,
          // Under the collar bones the chest is full, while the back is already hollow under the ridge.
          { ...form.stations[low]!, place: suprasternale, ...sideOf(girths[low]!, breadthOf(suprasternale, wide, turn)), corner: "front" as const, ...hollowOut(breadthOf(suprasternale, wide, turn), 0), squareAhead: 0, median: { front: before(notch, suprasternale), middle: middleOf(suprasternale), behind: spine(suprasternale) } },
          bend,
          ...form.stations.slice(low + 1, side).map((station, i) => {
            const place: number = rise(station.place);
            const [front, middle]: [number, number] = [ahead(place), middleOf(place)];
            const breadth: number = breadthOf(place, wide, turn);
            return { ...station, place, ...sideOf(girths[low + 1 + i]!, breadth), ...hollowOut(breadth, 0), median: { front, middle, behind: spine(place) ?? null } };
          }),
          ...(shared ? [] : [narrow({ ...form.stations[side]!, place: ridge })]),
          ...[...between, ...turned].map((place) => narrow({ place, square, front: start })),
          narrow({ ...form.stations[back]!, place: cervicale, corner: "behind", ...(shared && { also: "sideNeck" as const }) }),
          // Over its own section the neck runs straight on.
          section, ...rest.map(narrow),
        ].sort((a, b) => a.place - b.place),
      };
    };
    const laid: IHumanLimbForm = shape(wide);
    // Behind the jaw the skin of the head goes on where the trunk dives, so the tapes are read on a neck without its dive.
    const skin: IHumanLimbTube = prepareHumanLimbTube(
      { ...laid, reach: { ...reach, tipDepth: 0 } },
      way,
      AHEAD,
      body,
      undefined,
      undefined,
      true,
      laid.stations.findIndex(({ place }) => place >= chest),
    );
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
    const girth = squareHumanNeckTape(
      (normal) =>
        tapeHumanPlane(
          skin,
          { point, normal },
          find((place) => V.dot(normal, V.sub(bones(place).origin, point))) ?? stem.place,
          STEP,
          (turn) => {
            missing ??= turn;
          },
        ),
      leanHumanNeckTape(point, atlas, body.neckCircumference),
    );
    return {
      laid,
      measured,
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
    [share! * radius, 2 * share! * radius / (1 + ratio)],
    TAPE,
    ROUNDS,
  );
  const drawn: IDrawn = fit.drawn;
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
