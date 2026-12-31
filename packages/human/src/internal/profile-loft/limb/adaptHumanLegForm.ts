import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanExtremityDimensions,
} from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanMeasureStance } from "../../measure-landmarks/IHumanMeasureStance";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { leadHumanShin } from "./leadHumanShin";
import { padHumanStation } from "./padHumanStation";
import { partHumanLegs } from "./partHumanLegs";
import { placeHumanHeight } from "./placeHumanHeight";

/**
 * Take the tapes of the knee, the calf and the thigh to the person's stated heights, lay the
 * person's flesh round the bones, and give the leg the plane that parts it from the other one.
 */
export function adaptHumanLegForm(
  form: IHumanLimbForm,
  [upperLeg, knee, ankle]: readonly AutoMovieVector3Tuple[],
  body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape | "stature">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "sex" | "calfHeight" | "inseam" | "midpatellaHeight" | "glutealFurrowHeight" | "bimalleolarBreadth">>,
  measured?: NonNullable<IAutoMovieHumanExtremityDimensions["legs"]>["left"],
  miss?: HumanGirthMiss,
): IHumanLimbForm & { readonly legStations: Readonly<Record<number, number>> } {
  const stance: IHumanMeasureStance = {
    joints: { leftUpperLeg: upperLeg!, leftLowerLeg: knee!, leftFoot: ankle! },
  };
  const joints: readonly AutoMovieVector3Tuple[] = [upperLeg!, knee!, ankle!];
  const placeOf = (height: number): number | null => placeHumanHeight(joints, height);
  let upper: IHumanLimbForm.IStation | undefined;
  let lower: IHumanLimbForm.IStation | undefined;
  let kneeStation: IHumanLimbForm.IStation | undefined;
  let calfStation: IHumanLimbForm.IStation | undefined;
  let ankleStation: IHumanLimbForm.IStation | undefined;
  for (const station of form.stations) {
    const { girth } = station;
    if (girth.thighCircumference !== undefined) upper ??= station;
    if (girth.lowerThighCircumference === 1) lower ??= station;
    if (girth.kneeCircumference === 1 && Object.keys(girth).length === 1) kneeStation ??= station;
    if (girth.calfCircumference === 1 && Object.keys(girth).length === 1) calfStation ??= station;
    if (girth.ankleCircumference === 1 && Object.keys(girth).length === 1) ankleStation ??= station;
    if (upper && lower && kneeStation && calfStation && ankleStation) break;
  }
  const kneeLevel = kneeStation?.place;
  const calfLevel = calfStation?.place;
  const inseam = measured?.inseam ?? body.inseam;
  const move = (
    name: "midpatellaHeight" | "calfHeight", height: number | undefined, base: number | undefined, low: number, high: number,
  ): number => {
    if (height === undefined || base === undefined) return 0;
    // Both heights are above the same floor as the joints. No lateral
    // coordinate or plane normal enters the inverse of this centre line.
    const asked = placeOf(height);
    if (asked === null) {
      miss?.missing?.(name, base, height, "The leg does not descend throughout its length.");
      return 0;
    }
    const place = Math.min(high, Math.max(low, asked));
    if (miss && asked !== place) {
      // Only a clipped tape needs the forward ordinate. Project the
      // quadratic of frameHumanLimb on the vertical axis up to mid-shin,
      // then follow the straight lower bone.
      const t = place - 0.5;
      const drawn = knee![1] + (t < 1
        ? ((upperLeg![1] - knee![1]) * (1 - t) * (1 - t) + (ankle![1] - knee![1]) * t * t) / 2
        : (ankle![1] - knee![1]) * (place - 1));
      miss(name, place, height, drawn, "The knee and calf tapes must stay in order.");
    }
    return place - base;
  };
  const kneeShift = move("midpatellaHeight", kneeStation && (measured?.midpatellaHeight ?? body.midpatellaHeight), kneeLevel, 0.94, 1.12);
  const calfShift = move("calfHeight", calfStation && body.calfHeight, calfLevel, 1.15, 1.65);
  const thighHeight = inseam === undefined ? undefined
    : HUMAN_MEASURE_PLANES.thighCircumference(stance, {
      glutealFurrowHeight: body.glutealFurrowHeight ?? Infinity, inseam,
    }).point[1];
  const thigh = thighHeight === undefined ? undefined : placeOf(thighHeight);
  if (thigh === null && thighHeight !== undefined)
    miss?.missing?.("thighCircumference", upper!.place, body.thighCircumference,
      `The leg does not descend throughout its length. Cannot place the tape at ${thighHeight} mm.`);
  const tape = thigh ?? upper!.place;
  // Each leg ends at a plane beside the middle.
  const plane: ReturnType<typeof partHumanLegs> =
    partHumanLegs(
      body.thighCircumference,
      upperLeg![1] + tape * (knee![1] - upperLeg![1]),
      upperLeg!,
      ankle!,
    );
  const { tibialTuberosity: tuberosity } = form.swellings;
  const thighPlace = (place: number): number =>
    lower!.place + kneeShift - (lower!.place - place) * (lower!.place + kneeShift - tape) / (lower!.place - upper!.place);
  // Between two moved landmarks every station and muscle centre must keep
  // its order. Rigid offsets at either end can overlap when the calf rises.
  const shiftAt = (place: number): number => {
    if (kneeLevel === undefined || calfLevel === undefined || place <= kneeLevel)
      return kneeShift;
    if (place >= calfLevel) return calfShift;
    const share = (place - kneeLevel) / (calfLevel - kneeLevel);
    return (1 - share) * kneeShift + share * calfShift;
  };
  // Keep the authored station identity through the shift. The shin
  // inserts three more sections and the hip adds a seat above these.
  const legStations: Record<number, number> = {};
  const laid: IHumanLimbForm.IStation[] = form.stations.map((station) => {
    let next: IHumanLimbForm.IStation = padHumanStation(station, body);
    // The tape takes the narrowest ankle above the joint. The jaws take the least breadth
    // over the two bones below it. A convex section of least width w needs at least πw
    // around it (Cauchy's perimeter formula). ESTIMATE across builds and ages, allow
    // another 5% for the depth of the joint and the two projecting bones.
    if (station.calipers?.[0] === "bimalleolarBreadth" &&
      station.girth.ankleCircumference !== undefined && Object.keys(station.girth).length === 1) {
      const { bimalleolarBreadth, ankleCircumference } = body;
      if (bimalleolarBreadth !== undefined && ankleCircumference > 0) {
        const around = 1.05 * Math.PI * bimalleolarBreadth / ankleCircumference;
        if (around > station.girth.ankleCircumference)
          next = { ...next, girth: { ankleCircumference: around } };
      }
    }
    // The tape above the knee lies on the upper border of the same kneecap.
    if (kneeShift !== 0 && (station === kneeStation || station === lower))
      next = { ...next, place: station.place + kneeShift };
    if (station.girth.calfCircumference !== undefined) {
      // Any lower-calf station blending calf and ankle tapers linearly between the moved calf and the fixed ankle so station order never inverts.
      const tapered: boolean =
        station.girth.ankleCircumference !== undefined &&
        calfLevel !== undefined &&
        ankleStation !== undefined &&
        station.place > calfLevel &&
        station.place < ankleStation.place;
      next = {
        ...next,
        place: tapered
          ? station.place + calfShift * (ankleStation!.place - station.place) / (ankleStation!.place - calfLevel!)
          : station.place + shiftAt(station.place),
      };
    }
    // A girth between both tapes of the thigh keeps its share of the way between them.
    if (station.girth.thighCircumference !== undefined)
      next = { ...next, place: thighPlace(station.place) };
    legStations[station.place] = next.place;
    return next;
  });
  if (tuberosity) legStations[tuberosity.place] = tuberosity.place + shiftAt(tuberosity.place);
  // The shared mesh names these three rails by their reference places.
  // Preserve the authored addresses as well when a form moved a tape.
  if (lower) legStations[0.957] ??= legStations[lower.place]!;
  if (kneeStation) legStations[1.015] ??= legStations[kneeStation.place]!;
  if (tuberosity) legStations[1.128] ??= legStations[tuberosity.place]!;
  const stations: IHumanLimbForm.IStation[] = tuberosity
    ? leadHumanShin(laid, legStations[tuberosity.place]!, body)
    : laid;
  const reach: IHumanLimbForm.IReach = {
    ...form.reach,
    wall: joints.map(([x, y]) => x - plane(y)),
  };
  const movedThigh = !!upper && !!lower && (kneeShift !== 0 || tape !== upper.place);
  if (calfShift === 0 && kneeShift === 0 && !movedThigh) return { ...form, stations, reach, legStations };
  const swellings: Record<string, IHumanLimbForm.ISwelling> = {};
  for (const [name, swelling] of Object.entries(form.swellings)) {
    const { place } = swelling;
    // The distal vastus ends on the medial border of the patella. Its
    // belly belongs to the same interval as the lower thigh tapes,
    // while its insertion moves with the kneecap itself.
    if (name === "vastusMedialis" && movedThigh && place < lower!.place) {
      const centre = thighPlace(place);
      const end = place + swelling.below;
      swellings[name] = {
        ...swelling,
        place: centre,
        above: centre - thighPlace(place - swelling.above),
        below: (end < lower!.place ? thighPlace(end) : end + kneeShift) - centre,
      };
      continue;
    }
    if (place < 0.95 || place > 1.55) {
      swellings[name] = swelling;
      continue;
    }
    const shift = shiftAt(place);
    // Move the ends of each muscle with its attachments. Only the
    // part between the tapes stretches. A bony mark moves as a whole.
    if (swelling.tissue === "muscle" && kneeShift !== calfShift) {
      swellings[name] = {
        ...swelling,
        place: place + shift,
        above: swelling.above + (shift - shiftAt(place - swelling.above)),
        below: swelling.below + (shiftAt(place + swelling.below) - shift),
      };
    } else swellings[name] = shift === 0 ? swelling : { ...swelling, place: place + shift };
  }
  return { ...form, stations, swellings, reach, legStations };
}
