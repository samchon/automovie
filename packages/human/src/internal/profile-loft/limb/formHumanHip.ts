import type { IHumanHipFit } from "./IHumanHipFit";
import type { IHumanLimbForm } from "./IHumanLimbForm";

/** Form of the trunk or the leg with the sections at the hip as a person's hip needs them. */
export function formHumanHip(form: IHumanLimbForm, { ratio, square }: Pick<IHumanHipFit, "ratio" | "square">): IHumanLimbForm {
  return { ...form, stations: form.stations.map((station) => (station.section === "hip"
    ? { ...station, ratio: station.ratio * ratio, square: station.square + square } : station)) };
}
