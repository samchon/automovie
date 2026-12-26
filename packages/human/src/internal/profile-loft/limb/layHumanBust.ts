import { AutoMovieGeometryIllinois, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { carryHumanForm } from "./carryHumanForm";
import { findHumanNeckSide } from "./findHumanNeckSide";
import { placeHumanHeight } from "./placeHumanHeight";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Sections from the bust point up over the side neck point on which the tape finds the skin. The collar bone is hardly broader than two steps. */
const SECTIONS: number = 48;
/** A point of the skin is found to this length, in millimetres, and the tape to a tenth of one. */
const LEVEL: number = 1e-3;
const TAPE: number = 0.1;
const ROUNDS: number = 30;

/**
 * Take the bust of a trunk's form to the level at which the tape from the side neck point over
 * the skin to the bust point has the person's length.
 *
 * The bust point stands half the person's bust point width beside the median: on a woman at the
 * level of her breasts and on a man at that of his chest. On its way the chest keeps its depth from the back, whose
 * curve stays, and the skin between it and the notch of the breastbone stretches or shortens with the way.
 *
 * @param form Trunk before `layHumanNeckBase` has laid its neck.
 * @param way Points between which the places of the trunk are counted, in millimetres.
 * @param laid The same trunk with its neck laid, and its skin from the waist up.
 * @param miss Told where the base of the breast would reach the waist or the notch. The bust then stays between them.
 */
export function layHumanBust(
  form: IHumanLimbForm, way: readonly AutoMovieVector3Tuple[], laid: { readonly form: IHumanLimbForm; readonly tube: IHumanLimbTube },
  { sex, sideNeckToBustPoint: asked, bustPointWidth, sideNeckPointHeight }: Pick<IAutoMovieHumanBodyMeasures, "sex" | "sideNeckPointHeight">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "sideNeckToBustPoint" | "bustPointWidth">>, miss?: HumanGirthMiss,
): IHumanLimbForm {
  const { stations, breast } = form;
  const [waist, chest, notch]: (number | undefined)[] = [
    stations.find(({ section }) => section === "waist"), stations.find(({ section }) => section === "chest"), stations.find(({ level }) => level === "suprasternale"),
  ].map((station) => station?.place);
  const low: number | undefined = laid.form.stations.find(({ level }) => level === "suprasternale")?.place;
  const { reach, at, frame }: IHumanLimbTube = laid.tube;
  if (asked === undefined || bustPointWidth === undefined || !breast || waist === undefined || chest === undefined || notch === undefined
    || low === undefined || reach.tip === undefined) return form;

  const from: number = sex === "female" ? breast.place : chest;
  const neck: AutoMovieVector3Tuple = findHumanNeckSide(at, { sideNeck: sideNeckPointHeight, low, high: reach.tip }, [0, sideNeckPointHeight, 0]);
  const turn: number | null = AutoMovieGeometryIllinois.root((one) => at(from, one)[0] - bustPointWidth / 2, 0, 90, LEVEL, ROUNDS);
  if (turn === null) return form;
  const apex: AutoMovieVector3Tuple = at(from, turn);
  const [across, down]: AutoMovieVector3Tuple = V.sub(apex, neck);
  // The whole base of the breast lies between the waist and the notch.
  const [lowest, highest]: [number, number] = [waist + breast.fold, notch - breast.upper];
  if (down >= 0 || !(lowest < highest)) return form;

  // The tape lies in the plane through both points and straight ahead.
  const off = ([x, y]: AutoMovieVector3Tuple): number => (x - neck[0]) * down - (y - neck[1]) * across;
  const skin: AutoMovieVector3Tuple[] = [apex];
  for (let i: number = 1; i <= SECTIONS; ++i) {
    // A section leans, so the skin before the side neck point lies on a higher one.
    const place: number = from + (reach.tip - from) * i / SECTIONS;
    const met: number | null = AutoMovieGeometryIllinois.root((one) => off(at(place, one)), 0, 90, LEVEL, ROUNDS);
    if (met === null) continue;
    const point: AutoMovieVector3Tuple = at(place, met);
    if (point[1] < neck[1] && point[1] > apex[1]) skin.push(point);
  }
  const back: AutoMovieVector3Tuple[] = Array.from({ length: SECTIONS + 1 }, (_, i) => at(waist + (reach.tip! - waist) * i / SECTIONS, -90));
  /** How far forward the back lies at a height. */
  const backAt = (height: number): number => {
    const next: number = back.findIndex(([, y]) => y > height);
    if (next < 1) return back.at(next)![2];
    const [[, y, z], [, up, on]] = [back[next - 1]!, back[next]!];
    return z + (on - z) * (height - y) / (up - y);
  };
  const top: number = at(low, 90)[1];
  /** Length of the tape with the bust farther up by a rise. */
  const tape = (rise: number): number => {
    const wide: number = Math.sqrt(across * across + (down + rise) * (down + rise));
    const points: [number, number][] = skin.map(([x, y, z]) => {
      // Nothing moves above the notch.
      const height: number = y < top ? y + rise * (top - y) / (top - apex[1]) : y;
      return [((x - neck[0]) * across + (height - neck[1]) * (down + rise)) / wide, z - neck[2] + backAt(height) - backAt(y)];
    });
    const deep: number = points[0]![1];
    // The tape spans the hollows behind its straight way.
    const over: [number, number][] = points.filter(([along, ahead], i) => !i || (along > 0 && along < wide && ahead * wide > along * deep));
    return tapeHumanPoints([[0, 0], ...over]) - Math.sqrt(wide * wide + deep * deep);
  };
  const height: number = frame(from).origin[1];
  const riseTo = (place: number): number => frame(place).origin[1] - height;
  const [least, most]: [number, number] = [riseTo(lowest), riseTo(highest)];
  const rise: number = AutoMovieGeometryIllinois.root((one) => tape(one) - asked, least, most, TAPE, ROUNDS) ?? (asked < tape(most) ? most : least);
  if (Math.abs(tape(rise) - asked) > 1) miss?.("sideNeckToBustPoint", from, asked, tape(rise));
  const bust: number | null = placeHumanHeight(way, height + rise);
  // What lies below the waist stays, and the notch lies on the person already.
  return bust === null ? form : carryHumanForm(form, [0, waist, from, notch], [0, waist, bust, notch]);
}
