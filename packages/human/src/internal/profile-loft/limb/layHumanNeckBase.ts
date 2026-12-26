import { AutoMovieGeometryIllinois, AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { humanSuprasternaleForward } from "../../head/head-joints/humanSuprasternaleForward";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { frameHumanLimb } from "./frameHumanLimb";
import { measureHumanLimb } from "./measureHumanLimb";
import { placeHumanHeight } from "./placeHumanHeight";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { tapeHumanNeckBase } from "./tapeHumanNeckBase";

/** Stations that carry the narrowing sides from the side neck points up into the neck. */
const BETWEEN: readonly number[] = [0.25, 0.5, 0.75];

/** Tapes that agree to half a millimetre are the same to a tailor. */
const TAPE: number = 0.5;
const ROUNDS: number = 12;
/** A place is found to this distance of its section, in millimetres. */
const LEVEL: number = 1e-6;
const SEARCHES: number = 60;
/** The trunk's front axis starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

/** Sex of the person, heights of the neck base and the place of its back point ahead of the ankles, in millimetres. */
type IPoints = Pick<IAutoMovieHumanBodyMeasures,
  "sex" | "cervicaleHeight" | "cervicaleForward" | "sideNeckPointHeight" | "suprasternaleHeight">;

/**
 * Lay the neck and its base through the person's own points.
 *
 * ESTIMATE: the straight throat stands for its slight curve.
 *
 * The skin of the back passes through cervicale. The throat runs straight from
 * suprasternale to the front of the neck, whose section has the person's neck girth in
 * the proportion of the form. From the shoulders the sides narrow towards the neck, each
 * step by the same share of what is left. That share is the one with which the tape round
 * the base has the person's length at the side neck points.
 *
 * @param form Trunk whose stations name their levels. Without them it stays as it is.
 * @param way Points between which the places of the trunk are counted.
 * @param miss Told of a height that puts the points out of their order, whose form then stays as it is, and of a
 *   tape for which the base would be narrower than the neck or wider than the shoulders. The base then has the
 *   nearest breadth.
 */
export function layHumanNeckBase(
  form: IHumanLimbForm, way: readonly AutoMovieVector3Tuple[], body: IHumanGirths & IPoints, miss?: HumanGirthMiss,
): IHumanLimbForm {
  const [low, side, back] = (["suprasternale", "sideNeck", "cervicale"] as const)
    .map((level) => form.stations.findIndex((station) => station.level === level)) as [number, number, number];
  if (Math.min(low, side, back) < 1) return form;

  const frame: ReturnType<typeof frameHumanLimb> = frameHumanLimb(way, AHEAD);
  const find = (off: (place: number) => number): number | null =>
    AutoMovieGeometryIllinois.root(off, 1, way.length, LEVEL, SEARCHES);
  const notch: AutoMovieVector3Tuple =
    [0, body.suprasternaleHeight, body.cervicaleForward + humanSuprasternaleForward(body.neckBaseCircumference)];
  const nape: AutoMovieVector3Tuple = [0, body.cervicaleHeight, body.cervicaleForward];
  const suprasternale: number | null = find((place) => frame.ahead(notch, place));
  const sideNeck: number | null = placeHumanHeight(way, body.sideNeckPointHeight);
  const cervicale: number | null = find((place) => frame.ahead(nape, place));
  const chest: number = form.stations[low - 1]!.place;
  const tell = (measure: "suprasternaleHeight" | "sideNeckPointHeight" | "cervicaleHeight", place: number): IHumanLimbForm => {
    miss?.(measure, place, body[measure], frame(place).origin[1]);
    return form;
  };
  if (suprasternale === null || suprasternale <= chest) return tell("suprasternaleHeight", chest);
  if (sideNeck === null || sideNeck <= suprasternale) return tell("sideNeckPointHeight", suprasternale);
  const [from, to]: [number, number] = [form.stations[low]!.place, form.stations[side]!.place];
  const rise = (place: number): number => suprasternale + (place - from) / (to - from) * (sideNeck - suprasternale);
  const last: IHumanLimbForm.IStation = form.stations[side - 1]!;
  const beside: number = rise(last.place);
  if (cervicale === null || cervicale <= beside) return tell("cervicaleHeight", beside);
  const [first, ...rest]: IHumanLimbForm.IStation[] = form.stations.slice(back + 1).map((station) =>
    ({ ...station, place: station.place + cervicale - form.stations[back]!.place, ratio: station.ratio * (station.sex?.[body.sex] ?? 1) }));
  if (!first || sideNeck >= first.place) return tell("sideNeckPointHeight", first?.place ?? cervicale);

  const before = (point: AutoMovieVector3Tuple, place: number): number => {
    const { origin, front } = frame(place);
    return V.dot(front, V.sub(point, origin));
  };
  const levels: Readonly<Partial<Record<IHumanLimbForm.Level, number>>> = { suprasternale, sideNeck, cervicale };
  const swellings: IHumanLimbForm["swellings"] = Object.fromEntries(Object.entries(form.swellings).map(([name, swelling]) =>
    [name, { ...swelling, place: (swelling.level && levels[swelling.level]) ?? swelling.place }]));
  const { tip = cervicale, to: end }: IHumanLimbForm.IReach = form.reach;
  // The whole ring of the base is the trunk's own skin, so the trunk dives into the head above it alone.
  const reach: IHumanLimbForm.IReach = { ...form.reach, tip: cervicale, to: cervicale + end - tip };
  const radius: number = body.neckCircumference / (2 * Math.PI);
  // The neck's own section has its tape, so it stands before its base does.
  const own: IHumanLimbTube["at"] = prepareHumanLimbTube(
    { ...form, swellings, stations: [...form.stations.slice(0, back).filter(({ place }) => place < first.place), first, ...rest] },
    way, AHEAD, body, undefined, undefined, true, low - 1,
  ).at;
  const neck: number = own(first.place, 0)[0];
  const throat: AutoMovieVector3Tuple = V.sub(own(first.place, 90), notch);
  /** The straight way of the throat in the section of a place. */
  const ahead = (place: number): number =>
    before(V.add(notch, V.scale(throat, -frame.ahead(notch, place) / V.dot(frame(place).along, throat))), place);

  // The breastbone and the throat meet in a bend. Halfway to the next station the throat is straight again.
  const over: number = (suprasternale + rise(form.stations[low + 1]!.place)) / 2;
  const bend: IHumanLimbForm.IStation = { ...form.stations[low + 1]!, place: over, median: { front: ahead(over), behind: null, alone: true } };
  const shoulder: number = measureHumanLimb(form, body).girths[side - 1]! / Math.PI / (1 + last.ratio);
  /** Stations with the breadth at the side neck points, as a share of what the last one of the shoulders has over the neck. */
  const shape = (share: number): IHumanLimbForm => {
    const narrow = (station: Omit<IHumanLimbForm.IStation, "girth" | "ratio" | "side">, behind: number | null): IHumanLimbForm.IStation => {
      const left: number = AutoMovieGeometryMath.pow(share, (station.place - beside) / (sideNeck - beside));
      return {
        ...station, girth: { neckCircumference: 1 }, ratio: 2 * radius / (neck + (shoulder - neck) * left) - 1,
        side: 0, median: { front: ahead(station.place), behind },
      };
    };
    const { square, front: start } = form.stations[side]!;
    return {
      ...form,
      swellings, reach,
      stations: [
        ...form.stations.slice(0, low),
        { ...form.stations[low]!, place: suprasternale, median: { front: before(notch, suprasternale) } },
        bend,
        ...form.stations.slice(low + 1, side).map((station) => {
          const place: number = rise(station.place);
          return { ...station, place, median: { front: ahead(place), behind: null } };
        }),
        narrow({ ...form.stations[side]!, place: sideNeck }, null),
        ...BETWEEN.map((part) => narrow({ place: sideNeck + part * (first.place - sideNeck), square, front: start }, null)),
        narrow({ ...form.stations[back]!, place: cervicale }, before(nape, cervicale)),
        first, ...rest,
      ].sort((a, b) => a.place - b.place),
    };
  };
  const read = (share: number): number => tapeHumanNeckBase(
    prepareHumanLimbTube(shape(share), way, AHEAD, body, undefined, undefined, true, low - 1).at,
    { cervicale, sideNeck, low: suprasternale, high: first.place },
  );
  // Both ends are breadths that no neck base passes: that of the neck itself, and that of the shoulders.
  const share: number | null = AutoMovieGeometryIllinois.root((part) => read(part) - body.neckBaseCircumference, 0, 1, TAPE, ROUNDS);
  if (share !== null) return shape(share);
  const [least, most]: [number, number] = [read(0), read(1)];
  const nearest: 0 | 1 = body.neckBaseCircumference < least ? 0 : 1;
  miss?.("neckBaseCircumference", sideNeck, body.neckBaseCircumference, nearest ? most : least);
  return shape(nearest);
}
