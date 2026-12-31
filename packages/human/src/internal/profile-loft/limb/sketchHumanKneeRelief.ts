import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { projectHumanRelief } from "./projectHumanRelief";

/**
 * End the superior patellar facet at the measured knee section. The
 * ligament below the inferior pole is narrower than the patella and
 * runs towards the tuberosity. Place the recess beside the ligament.
 *
 * @reference HUMAN_LEG_FORM patella and tibialTuberosity for the tendon's
 *   course, the upper pole tape and the size of the patellar relief.
 */
export function sketchHumanKneeRelief(
  leg: Pick<IHumanSkinSketch, "profile" | "legStations" | "lowerPatella">, breadth: number,
  form: IHumanLimbForm = HUMAN_LEG_FORM,
): Readonly<Record<string, IHumanSkinSketch>> {
  const host = leg.profile!;
  const stations = leg.legStations!;
  const bone = form.swellings.patella ?? HUMAN_LEG_FORM.swellings.patella!;
  const tendon = form.swellings.tibialTuberosity ?? HUMAN_LEG_FORM.swellings.tibialTuberosity!;
  const border = form.stations.find(({ girth }) => girth.lowerThighCircumference === 1)?.place ?? 0.957;
  const centre = form.stations.find(({ girth, through }) => through && girth.kneeCircumference === 1)?.place ?? 1.015;
  const upper = stations[border] ?? border;
  const knee = stations[centre] ?? centre;
  const shin = stations[tendon.place] ?? tendon.place;
  // An incompatible survey has no measured pole. Split the available
  // skin interval without publishing that division as a landmark.
  const pole = leg.lowerPatella ?? (knee + shin) / 2;
  // ESTIMATE. Resolve the bone's superior facet above the measured
  // section and the shallow hollow beside the ligament below.
  const height = breadth * bone.height;
  return {
    patella: projectHumanRelief(host, [upper, knee], bone.direction, bone.width,
      0.4 * height, 0, false, 0.22 * breadth),
    infrapatellarHollow: projectHumanRelief(host, [pole, shin],
      tendon.direction - tendon.width, tendon.width * 0.7, -0.25 * height, 0, false, 0.14 * breadth),
  };
}
