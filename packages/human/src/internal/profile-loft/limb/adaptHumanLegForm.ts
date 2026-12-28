import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanMeasureStance } from "../../measure-landmarks/IHumanMeasureStance";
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
): IHumanLimbForm {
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
  const { inseam } = body;
  const midpatellaHeight = kneeStation && body.midpatellaHeight;
  const calfHeight = calfStation && body.calfHeight;
  const kneePlace: number | null = midpatellaHeight === undefined
    ? null
    : placeOf(
        HUMAN_MEASURE_PLANES.kneeCircumference(stance, { midpatellaHeight }).point[1],
      );
  const kneeShift: number = kneePlace !== null && kneeStation !== undefined
    ? Math.min(1.12, Math.max(0.94, kneePlace)) - kneeStation.place
    : 0;
  const calfPlace: number | null = calfHeight === undefined
    ? null
    : placeOf(calfHeight);
  const calfShift: number = calfPlace !== null && calfStation !== undefined
    ? Math.min(1.65, Math.max(1.15, calfPlace)) - calfStation.place
    : 0;
  const tape: number = (inseam === undefined ? null
    : placeOf(HUMAN_MEASURE_PLANES.thighCircumference(stance, { glutealFurrowHeight: body.glutealFurrowHeight ?? Infinity, inseam }).point[1])) ?? upper!.place;
  // Each leg ends at a plane beside the middle.
  const plane: ReturnType<typeof partHumanLegs> =
    partHumanLegs(
      body.thighCircumference,
      upperLeg![1] + tape * (knee![1] - upperLeg![1]),
      upperLeg!,
      ankle!,
    );
  const { tibialTuberosity: tuberosity } = form.swellings;
  // Between two moved landmarks every station and muscle centre must keep
  // its order. Rigid offsets at either end can overlap when the calf rises.
  const between = (place: number): number => {
    if (!kneeStation || !calfStation || place <= kneeStation.place)
      return place +
      kneeShift;
    if (place >= calfStation.place) return place + calfShift;
    const share: number = (place -
      kneeStation.place) /
      (calfStation.place -
      kneeStation.place);
    return place + ((1 - share) * kneeShift + share * calfShift);
  };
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
        calfStation !== undefined &&
        ankleStation !== undefined &&
        station.place > calfStation.place &&
        station.place < ankleStation.place;
      next = {
        ...next,
        place: tapered
          ? station.place + calfShift * (ankleStation!.place - station.place) / (ankleStation!.place - calfStation!.place)
          : between(station.place),
      };
    }
    // A girth between both tapes of the thigh keeps its share of the way between them.
    if (station.girth.thighCircumference !== undefined)
      next = { ...next, place: lower!.place + kneeShift - (lower!.place - station.place) * (lower!.place + kneeShift - tape) / (lower!.place - upper!.place) };
    return next;
  });
  const stations: IHumanLimbForm.IStation[] = tuberosity
    ? leadHumanShin(laid, between(tuberosity.place), body)
    : laid;
  const reach: IHumanLimbForm.IReach = {
    ...form.reach,
    wall: joints.map(([x, y]) => x - plane(y)),
  };
  if (calfShift === 0 && kneeShift === 0) return { ...form, stations, reach };
  const swellings: Record<string, IHumanLimbForm.ISwelling> = {};
  for (const [name, swelling] of Object.entries(form.swellings)) {
    swellings[name] = swelling.place >= 0.95 && swelling.place <= 1.55
      ? { ...swelling, place: between(swelling.place) } : swelling;
  }
  return { ...form, stations, swellings, reach };
}
