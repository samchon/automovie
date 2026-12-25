import type { IHumanHipFit } from "./IHumanHipFit";
import type { IHumanLimbForm } from "./IHumanLimbForm";

/** Share of the hip aspect ratio carried into the proximal thigh so the lateral contour tapers smoothly. */
const THIGH_TAPER: number = 1;

/** Form of the trunk or the leg with the sections at the hip as a person's hip needs them. */
export function formHumanHip(form: IHumanLimbForm, { ratio, square }: Pick<IHumanHipFit, "ratio" | "square">): IHumanLimbForm {
  return { ...form, stations: form.stations.map((station) => {
    if (station.section === "hip")
      return { ...station, ratio: station.ratio * ratio, square: station.square + square };
    if (station.girth.thighCircumference !== undefined && ratio > 1)
      return { ...station, ratio: station.ratio * (1 + THIGH_TAPER * (ratio - 1)) };
    return station;
  }) };
}
