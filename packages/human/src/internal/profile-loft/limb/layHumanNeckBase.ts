import { AutoMovieGeometryIllinois, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import { humanSuprasternaleForward } from "../../head/head-joints/humanSuprasternaleForward";
import type { IHumanChinFloor } from "../face/IHumanChinFloor";
import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { frameHumanLimb } from "./frameHumanLimb";
import { layHumanBack } from "./layHumanBack";
import { levelHumanSections } from "./levelHumanSections";
import { measureHumanLimb } from "./measureHumanLimb";
import { placeHumanHeight } from "./placeHumanHeight";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { tapeHumanNeckBase } from "./tapeHumanNeckBase";

/** Stations that carry the narrowing sides and the straight nape from the lower of their points up into the neck. */
const BETWEEN: readonly number[] = [0.25, 0.5, 0.75];

/**
 * The hollow of the nape behind the atlas, as a share of the neck's mean radius. ESTIMATE: 1.0 on an
 * average woman and 0.8 on an average man, where a surface survey puts the nape point on their heads,
 * 0.82 of the way from the glabella to the opisthocranion and 0.41 of the head's length below it.
 *
 * @reference Robbins (1983), UMTRI-83-53-2 table 9.
 */
const HOLLOW: number = 0.9;

/**
 * How far the skin over the shoulder stays inside an ellipse half way from its side to the front and to the back, as shares of it. ESTIMATE:
 * 110 mm beside the median of a woman and 120 of a man the shoulder has fallen 5 and 4 mm at 20 mm behind its ridge, 27 and 22 at 40, and 10
 * and 8 at 20 mm before it, 38 and 34 at 40.
 */
const SHOULDER: { readonly ahead: number; readonly behind: number } = { ahead: 0.23, behind: 0.17 };

/** Tapes that agree to half a millimetre are the same to a tailor. The trials take half of it, for they are fitted without the trunk below the chest. */
const TAPE: number = 0.25;
const ROUNDS: number = 12;
/** The throat passes the end of the floor under the chin this closely, in millimetres. */
const CHIN: number = 0.5;
/** ESTIMATE: the neck is taped this far under the end of the throat, where the round of the floor under the chin has run out, in millimetres. */
const UNDER: number = 10;
/** The neck's own section lies this far over cervicale at least, in bones. */
const OVER: number = 0.1;
/** ESTIMATE: half the way between the side neck points is longer than the half breadth of the neck by this share of the neck's radius. */
const WIDER: number = 0.3;
/** ESTIMATE: no neck gives up more than half of its depth over its breadth to the chin. */
const FLATTEST: number = 0.5;
/** A place is found to this distance of its section, in millimetres. */
const LEVEL: number = 1e-6;
const SEARCHES: number = 60;
/** The trunk's front axis starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

type IFloor = Pick<IHumanChinFloor, "way" | "end">;

/** Sex, stature and shoulder points of the person, heights of the neck base and the place of its back point ahead of the ankles, in millimetres. */
type IPoints = Pick<IAutoMovieHumanBodyMeasures,
  "sex" | "stature" | "acromialHeight" | "biacromialBreadth" | "cervicaleHeight" | "cervicaleForward" | "sideNeckPointHeight" | "suprasternaleHeight">
  & Partial<Pick<IAutoMovieHumanBodyMeasures, "backNeckToWaist" | "waistHeight">>;

/**
 * Lay the neck and its base through the person's own points.
 *
 * ESTIMATE: the straight throat and the straight nape stand for their slight curves.
 *
 * The nape runs from cervicale to its hollow behind the atlas and on in that line. There
 * the neck's own section has its back, with the person's neck girth in the proportion of
 * the form, and so its front. It meets the throat under its end at the chin, as a tape does. The throat runs straight up to it from suprasternale. The
 * sides rise in a straight line from the shoulder points towards the side of the neck. Then
 * they turn up into that section, ever steeper and without a corner. Their breadth at the side neck
 * points is the one with which the tape round the base has the person's length. Down to the waist the back runs on as `layHumanBack` lays it.
 *
 * @param form Trunk whose stations name their levels. Without them it stays as it is.
 * @param way Points between which the places of the trunk are counted.
 * @param miss Told of a height that puts the points out of their order, whose form then stays as it is, and of a
 *   tape for which the base would be narrower than the neck or wider than the shoulders. The base then has the
 *   nearest breadth.
 * @param floor Floor under the chin, before whose end the throat may not meet it. Without one the neck knows of no chin.
 */
export function layHumanNeckBase(
  form: IHumanLimbForm, way: readonly AutoMovieVector3Tuple[], body: IHumanGirths & IPoints, miss?: HumanGirthMiss, floor?: IFloor,
): IHumanLimbForm {
  const [low, side, back] = (["suprasternale", "sideNeck", "cervicale"] as const)
    .map((level) => form.stations.findIndex((station) => station.level === level)) as [number, number, number];
  if (Math.min(low, side, back) < 1) return form;

  const bones: ReturnType<typeof frameHumanLimb> = frameHumanLimb(way, AHEAD);
  const find =(off: (place: number) => number): number | null =>
    AutoMovieGeometryIllinois.root(off, 1, way.length, LEVEL, SEARCHES);
  const notch: AutoMovieVector3Tuple =
    [0, body.suprasternaleHeight, body.cervicaleForward + humanSuprasternaleForward(body)];
  const nape: AutoMovieVector3Tuple = [0, body.cervicaleHeight, body.cervicaleForward];
  // The neck and its base stand across the bones.
  const suprasternale: number | null = find((place) => bones.ahead(notch, place));
  const sideNeck: number | null = placeHumanHeight(way, body.sideNeckPointHeight);
  const cervicale: number | null = find((place) => bones.ahead(nape, place));
  const chest: number = form.stations[low - 1]!.place;
  const tell = (measure: "suprasternaleHeight" | "sideNeckPointHeight" | "cervicaleHeight", place: number): IHumanLimbForm => {
    miss?.(measure, place, body[measure], bones(place).origin[1]);
    return form;
  };
  if (suprasternale === null || suprasternale <= chest) return tell("suprasternaleHeight", chest);
  if (sideNeck === null || sideNeck <= suprasternale) return tell("sideNeckPointHeight", suprasternale);
  const level: IHumanLimbForm.IReach["level"] = form.reach.level && { ...form.reach.level, turned: suprasternale };
  const frame: ReturnType<typeof frameHumanLimb> = level ? levelHumanSections(bones, level) : bones;
  const [from, to]: [number, number] = [form.stations[low]!.place, form.stations[side]!.place];
  const rise = (place: number): number => suprasternale + (place - from) / (to - from) * (sideNeck - suprasternale);
  const last: IHumanLimbForm.IStation = form.stations[side - 1]!;
  const beside: number = rise(last.place);
  if (cervicale === null || cervicale <= beside) return tell("cervicaleHeight", beside);
  const [stem, ...rest]: IHumanLimbForm.IStation[] = form.stations.slice(back + 1).map((station) =>
    ({ ...station, place: station.place + cervicale - form.stations[back]!.place, ratio: station.ratio * (station.sex?.[body.sex] ?? 1) }));
  if (!stem || sideNeck >= stem.place) return tell("sideNeckPointHeight", stem?.place ?? cervicale);

  const before = (point: AutoMovieVector3Tuple, place: number): number => {
    const { origin, front } = frame(place);
    return V.dot(front, V.sub(point, origin));
  };
  /** Where a straight line meets the section of a place, before the bones. */
  const cross = (start: AutoMovieVector3Tuple, line: AutoMovieVector3Tuple, place: number): number =>
    before(V.add(start, V.scale(line, -frame.ahead(start, place) / V.dot(frame(place).along, line))), place);
  const radius: number = body.neckCircumference / (2 * Math.PI);
  // The middle of the neck, where the way ends, halves the bones between the root of the neck and the atlas.
  const [root, middle] = way.slice(-2) as [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  const hollow: AutoMovieVector3Tuple = V.add(V.combine([[2, middle], [-1, root]]), V.scale(AHEAD, -HOLLOW * radius));
  /** The straight way of the nape in the section of a place. */
  const behind = (place: number): number => cross(nape, V.sub(hollow, nape), place);
  /**
   * Where a tape goes round the neck: under the end of the throat before and over cervicale behind. With a section that passes
   * through the floor under the chin the neck would have its girth at no level.
   */
  const taped = ({ way: along, end }: IFloor): number => {
    const { origin, front } = frame(stem.place);
    const fore: number = behind(stem.place) + 4 * radius * stem.ratio / (1 + stem.ratio);
    const throat: AutoMovieVector3Tuple = V.unit(V.sub(V.add(origin, V.scale(front, fore)), notch))!;
    const off: AutoMovieVector3Tuple = V.sub(end, notch);
    const past: number = Math.max(0, (off[2] * throat[1] - off[1] * throat[2]) / (along[1] * throat[2] - along[2] * throat[1]));
    const point: AutoMovieVector3Tuple = V.combine([[1, end], [past, along], [-UNDER, throat]]);
    // Above the side neck points the line of the shoulders needs twice the height at which it would meet the neck, to turn into it without a ledge.
    const turn: number = 2 * WIDER * radius * (body.sideNeckPointHeight - body.acromialHeight) / (body.biacromialBreadth / 2 - (1 + WIDER) * radius);
    const least: number = Math.max(placeHumanHeight(way, body.sideNeckPointHeight + turn) ?? stem.place, cervicale + OVER);
    return Math.min(stem.place, Math.max(find((place) => bones.ahead(point, place)) ?? stem.place, least));
  };
  const first: IHumanLimbForm.IStation = floor ? { ...stem, place: taped(floor) } : stem;
  const levels: Readonly<Record<IHumanLimbForm.Level, number>> = { suprasternale, sideNeck, cervicale };
  const swellings: IHumanLimbForm["swellings"] = Object.fromEntries(Object.entries(form.swellings).map(([name, swelling]) =>
    [name, swelling.level ? { ...swelling, place: levels[swelling.level] } : swelling]));
  // The person's neck girth is that of the trunk's own skin, so the trunk dives into the head above it alone, and only behind the
  // jaw. Where the neck is taped, the join would run round it as a ledge.
  // It dives as deep as the head's root in the trunk, and on up to its end. A shallow end would lie along the skin of a narrower head and stand out of it.
  const { depth, over: dive, end } = HUMAN_HEAD_REACH;
  const steps: number = (end - stem.place) / dive;
  const reach: IHumanLimbForm.IReach = { ...form.reach, level, tip: stem.place, tipDepth: depth * steps * steps, to: end };
  const waist: number | undefined = form.stations.find(({ section }) => section === "waist")?.place;
  /** Place of the highest section that the person's own breadth and depth of the chest lay. */
  const measured: number = form.stations.find(({ section }) => section === "chest")?.place ?? chest;
  // No section above the chest reaches down to the waist.
  const spine: (place: number) => number | undefined = waist === undefined ? () => undefined : layHumanBack(frame,
    prepareHumanLimbTube({ ...form, stations: form.stations.slice(0, low) }, way, AHEAD, body, undefined, undefined, true).at(waist, -90), nape, body);
  const sectionOf = (ratio: number): IHumanLimbForm.IStation =>
    ({ ...first, ratio, front: 2 * ratio / (1 + ratio) + behind(first.place) / radius, median: { behind: behind(first.place) } });
  /**
   * The neck's own section in the proportion of the form, and its skin. Where its front would leave the chin no floor, the
   * girth goes to the sides until the throat passes the end of the shortest floor.
   */
  const clearChin = (): { readonly section: IHumanLimbForm.IStation; readonly own: IHumanLimbTube["at"] } => {
    const usual: IHumanLimbForm.IStation = sectionOf(first.ratio);
    const at: IHumanLimbTube["at"] = stand(usual);
    if (!floor) return { section: usual, own: at };
    const most: number = cross(notch, V.sub(floor.end, notch), first.place);
    const past = (skin: IHumanLimbTube["at"]): number => before(skin(first.place, 90), first.place) - most;
    if (past(at) <= CHIN) return { section: usual, own: at };
    const ratio: number = AutoMovieGeometryIllinois.root((one) => past(stand(sectionOf(one))), FLATTEST * first.ratio, first.ratio, CHIN, ROUNDS)
      ?? FLATTEST * first.ratio;
    return { section: sectionOf(ratio), own: stand(sectionOf(ratio)) };
  };
  // The neck's own section has its tape, so it stands before its base does.
  const stand = (neck: IHumanLimbForm.IStation): IHumanLimbTube["at"] => prepareHumanLimbTube(
    { ...form, swellings, stations: [...form.stations.slice(0, back).filter(({ place }) => place < first.place), neck, ...rest] },
    way, AHEAD, body, undefined, undefined, true, low - 1,
  ).at;
  const { section, own }: { readonly section: IHumanLimbForm.IStation; readonly own: IHumanLimbTube["at"] } = clearChin();
  const neck: number = own(first.place, 0)[0];
  const throat: AutoMovieVector3Tuple = V.sub(own(first.place, 90), notch);
  /** The straight way of the throat in the section of a place. */
  const ahead = (place: number): number => cross(notch, throat, place);

  /** Share of the way from the neck's own section down to the shoulders. */
  const down = (place: number): number => (first.place - place) / (first.place - beside);
  /**
   * Where a section is broadest. At the shoulders that is between the person's shoulder points, and at the neck half way
   * between the throat and the nape. A depth of the form behind the notch would take the shoulders back with it.
   */
  const middleOf = (place: number): number => {
    const share: number = Math.min(1, Math.max(0, down(place)));
    return share * cross([0, body.suprasternaleHeight, humanAcromionForward(body)], [0, 1, 0], place)
      + (1 - share) * (ahead(place) + behind(place)) / 2;
  };

  // The breastbone and the throat meet in a bend. Halfway to the next station the throat is straight again.
  const over: number = (suprasternale + rise(form.stations[low + 1]!.place)) / 2;
  const bend: IHumanLimbForm.IStation = { ...form.stations[low + 1]!, place: over, alone: "front", median: { front: ahead(over), behind: null, middle: middleOf(over) } };
  const { girths }: IHumanLimbMeasures = measureHumanLimb(form, body);
  /** Height of the side of a section. */
  const heightOf = (place: number): number => {
    const { origin, front } = frame(place);
    return origin[1] + front[1] * middleOf(place);
  };
  /** Place of the section whose sides are the side neck points. It leans, so its bone lies at another height. */
  const ridge: number = AutoMovieGeometryIllinois.root((place) => heightOf(place) - body.sideNeckPointHeight, beside, first.place, LEVEL, SEARCHES) ?? sideNeck;
  /**
   * Half breadth of the shoulders at a place. Their upper line falls straight from the side neck point to the skin over the
   * acromion, and below the acromion the arm carries the skin on.
   *
   * @param side Half the way between both side neck points.
   */
  const breadthOf = (place: number, side: number): number => {
    const share: number = Math.max(0, heightOf(place) - body.acromialHeight) / (body.sideNeckPointHeight - body.acromialHeight);
    return body.biacromialBreadth / 2 + share * (side - body.biacromialBreadth / 2);
  };
  const sideOf = (girth: number, breadth: number): Pick<IHumanLimbForm.IStation, "ratio" | "beside"> =>
    ({ ratio: girth / Math.PI / breadth - 1, beside: breadth });
  // The shoulder points need not lie at the height of the notch.
  const acromion: number | null = find((place) => heightOf(place) - body.acromialHeight);
  const edge: readonly IHumanLimbForm.IStation[] = acromion === null || acromion <= chest || acromion >= beside ? []
    : [{ ...form.stations[low]!, level: undefined, place: acromion, alone: "side", ...sideOf(girths[low]!, body.biacromialBreadth / 2) }];
  /** How much a section stays inside an ellipse before and behind the ridge of the shoulder. The neck itself is round. */
  const hollowOut = (breadth: number, square: number): Pick<IHumanLimbForm.IStation, "square" | "squareAhead"> => {
    const share: number = Math.max(0, 1 - neck * neck / (breadth * breadth));
    return { square: square - share * SHOULDER.behind, squareAhead: square - share * SHOULDER.ahead };
  };
  /** @param wide Half the way between both side neck points. */
  const shape = (wide: number): IHumanLimbForm => {
    const span: number = first.place - ridge;
    /**
     * How much the sides would narrow on that span if the line of the shoulders ran straight on. A cubic takes it over at the side neck
     * point and ends level on the neck. Steeper than three times the way to the neck it would run narrower than the neck above.
     */
    const lead: number = Math.min(3 * (wide - neck), span * (breadthOf(beside, wide) - wide) / (ridge - beside));
    const narrow = (station: Omit<IHumanLimbForm.IStation, "girth" | "ratio" | "side">): IHumanLimbForm.IStation => {
      const { place } = station;
      const on: number = Math.min(1, (place - ridge) / span);
      const breadth: number = on < 0 ? breadthOf(place, wide) : neck + (1 - on) * (1 - on) * ((1 + 2 * on) * (wide - neck) - on * lead);
      const [front, middle]: [number, number] = [ahead(place), middleOf(place)];
      return {
        ...station, girth: { neckCircumference: 1 }, ratio: 2 * radius / breadth - 1, ...hollowOut(breadth, station.square),
        side: 0, median: { front, middle, behind: place < cervicale ? spine(place) ?? null : behind(place) },
      };
    };
    const { square, front: start } = form.stations[side]!;
    // The nape is straight from cervicale on, which lies below the side neck points on some people.
    const bottom: number = Math.min(ridge, cervicale);
    return {
      ...form,
      swellings, reach,
      stations: [
        ...form.stations.slice(0, low).map((station) => {
          const back: number | undefined = station.section === "waist" ? undefined : spine(station.place);
          if (back === undefined) return station;
          // No person measures the trunk between the chest and the shoulders, so there the front and the sides run straight on.
          return { ...station, ...(station.place > measured && { alone: "behind" as const }), median: { behind: back } };
        }),
        ...edge,
        // Under the collar bones the chest is full, while the back is already hollow under the ridge.
        { ...form.stations[low]!, place: suprasternale, ...sideOf(girths[low]!, breadthOf(suprasternale, wide)), corner: "front" as const, ...hollowOut(breadthOf(suprasternale, wide), 0), squareAhead: 0, median: { front: before(notch, suprasternale), middle: middleOf(suprasternale), behind: spine(suprasternale) } },
        bend,
        ...form.stations.slice(low + 1, side).map((station, i) => {
          const place: number = rise(station.place);
          const [front, middle]: [number, number] = [ahead(place), middleOf(place)];
          const breadth: number = breadthOf(place, wide);
          return { ...station, place, ...sideOf(girths[low + 1 + i]!, breadth), ...hollowOut(breadth, 0), median: { front, middle, behind: spine(place) ?? null } };
        }),
        narrow({ ...form.stations[side]!, place: ridge }),
        ...BETWEEN.map((part) => narrow({ place: bottom + part * (first.place - bottom), square, front: start })),
        narrow({ ...form.stations[back]!, place: cervicale, corner: "behind" }),
        // Up to where the head leaves it, the neck runs straight on.
        section, ...(first.place + OVER < stem.place ? [narrow(stem)] : []), ...rest.map(narrow),
      ].sort((a, b) => a.place - b.place),
    };
  };
  const read = (wide: number): number => tapeHumanNeckBase(
    prepareHumanLimbTube(shape(wide), way, AHEAD, body, undefined, undefined, true, low - 1).at,
    { cervicale, sideNeck: body.sideNeckPointHeight, low: suprasternale, high: first.place },
  );
  // Both ends are breadths that no neck base passes: that of the neck itself, and that of the shoulders.
  const edges: readonly [number, number] = [neck, body.biacromialBreadth / 2];
  const wide: number | null = AutoMovieGeometryIllinois.root((one) => read(one) - body.neckBaseCircumference, ...edges, TAPE, ROUNDS);
  if (wide !== null) return shape(wide);
  const [least, most]: [number, number] = [read(edges[0]), read(edges[1])];
  const nearest: 0 | 1 = body.neckBaseCircumference < least ? 0 : 1;
  miss?.("neckBaseCircumference", ridge, body.neckBaseCircumference, nearest ? most : least);
  return shape(edges[nearest]);
}
