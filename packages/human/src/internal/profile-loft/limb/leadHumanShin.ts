import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Skin over the tuberosity before the bones, as a share of the mean radius of a knee of the usual weight. ESTIMATE: 58 mm on an
 * average woman, 8 behind the kneecap. The crest leans by 4 degrees (Funk), which is 22 mm down to the ankle, and the flesh
 * over the tuberosity is 14.7 mm thick (PMC12154961).
 */
const TUBEROSITY: number = 1;
/** Millimetres that it goes out for one of the mean radius of a heavier knee, as `padHumanStation` lays the flesh there. */
const AHEAD: number = 0.3;
/** Shares of the way from the tuberosity to the ankle at which the shin has a line of its own over and under the calf. The mark of the tuberosity runs out over the first. */
const [HIGH, LOW]: readonly [number, number] = [0.1, 0.8];
/**
 * Lead the front of the lower leg from the tuberosity to the ankle.
 *
 * The crest of the shin lies close under the skin and is nearly straight from front to back, so the front of the leg follows
 * it and the calf stands behind it. The skin lies a little before the straight line in the upper half, where the muscle beside
 * the crest adds to it, and a little behind it over the ankle.
 *
 * ESTIMATE: 3.5 mm before the line at 0.4 of the way and 2.3 behind it at 0.9. The crest is read from 435 tibiae
 * (PMC6414627), its bow from eight (Funk, IRCOBI 2003), and no profile of the skin is published.
 *
 * @param stations Those of the person, with the flesh that the person has.
 * @param place Place of the tuberosity.
 */
export function leadHumanShin(
  stations: readonly IHumanLimbForm.IStation[], place: number, body: Readonly<Partial<Record<HumanLimbTape, number>>> & { readonly stature: number },
): IHumanLimbForm.IStation[] {
  let knee: IHumanLimbForm.IStation | undefined;
  let ankle: IHumanLimbForm.IStation | undefined;
  for (const station of stations) {
    if (station.girth.kneeCircumference === 1) knee ??= station;
    if (station.least !== undefined) ankle ??= station;
    if (knee && ankle) break;
  }
  if (!knee || !ankle || knee.usual === undefined) return [...stations];
  const lean: number = knee.usual * body.stature / (2 * Math.PI);
  const top: number = TUBEROSITY * lean +
    AHEAD * (body.kneeCircumference! / (2 *
    Math.PI) -
    lean);
  const low: number = (ankle.front +
    2 * ankle.ratio / (1 +
    ankle.ratio)) * body.ankleCircumference! /
    (2 *
    Math.PI);
  const length: number = ankle.place - place;
  const frontAt = (at: number): number => {
    const way: number = (at - place) / length;
    return top +
      (low -
      top) * way +
      2.26 * lean * way * way * (1 -
      way) * (0.68 -
      way);
  };
  const alone = (
    at: number,
    girth: IHumanLimbForm.IStation["girth"],
    like: IHumanLimbForm.IStation,
  ): IHumanLimbForm.IStation =>
    ({
      place: at,
      girth,
      ratio: like.ratio,
      square: like.square,
      side: like.side,
      front: like.front,
      alone: "front",
      median: { front: frontAt(at), behind: null },
    });
  const result: IHumanLimbForm.IStation[] = [];
  const high: number = place + HIGH * length;
  const lowMark: number = place + LOW * length;
  let next: number = 0;
  // Merge the three crest heights with the ordered tapes. On a tie the upper
  // two heights precede the calf tape and the lower one follows it.
  for (const station of stations) {
    const at: number = station.place;
    if (next === 0 && at >= place) {
      result.push(alone(place, { kneeCircumference: GIRTH }, knee));
      ++next;
    }
    if (next === 1 && at >= high) {
      result.push(alone(high, { kneeCircumference: GIRTH }, knee));
      ++next;
    }
    if (next === 2 && at > lowMark) {
      result.push(alone(lowMark, { ankleCircumference: 1.15 }, ankle));
      ++next;
    }
    if (station.girth.calfCircumference !== undefined)
      result.push({ ...station, median: { front: frontAt(at) } });
    else if (at < place || at >= ankle.place) result.push(station);
  }
  return result;
}

/** Girth of the leg at the tuberosity against that of the knee. It only starts the search. */
const GIRTH: number = 0.96;
