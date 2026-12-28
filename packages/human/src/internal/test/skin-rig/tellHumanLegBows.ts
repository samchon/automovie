/**
 * Compare the longitudinal bends of upright leg sections without a hip, a pose or a mesh.
 *
 * Run from packages/human with
 * `node scripts/source.ts src/internal/test/skin-rig/tellHumanLegBows.ts hamstrings.height=0 2.front=0`.
 * Each argument changes one form. Separate changes of the same form by commas.
 */
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_LEG_FORM } from "../../profile-loft/limb/HUMAN_LEG_FORM";
import type { IHumanLimbForm } from "../../profile-loft/limb/IHumanLimbForm";
import { standHumanTestLeg } from "./standHumanTestLeg";

/** Places from the lower thigh over the knee to the calf. */
const KNEE: readonly number[] = Array.from({ length: 15 }, (_, i) => 0.7 + i * 0.05);

/** Compare a station by index or a swelling by name. */
function change(form: IHumanLimbForm, edit: string): IHumanLimbForm {
  const [key, value] = edit.split("=") as [string, string];
  const [name, field] = key.split(".") as [string, string];
  if (/^\d+$/u.test(name))
    return { ...form, stations: form.stations.map((station, i) => i === Number(name) ? { ...station, [field]: Number(value) } : station) };
  return { ...form, swellings: { ...form.swellings, [name]: { ...form.swellings[name]!, [field]: Number(value) } } };
}

for (const edit of ["", ...process.argv.slice(2)]) {
  const form: IHumanLimbForm = edit.split(",").filter(Boolean).reduce(change, HUMAN_LEG_FORM);
  for (const name of ["woman", "man"] as const) {
    const leg = standHumanTestLeg(name, form);
    const sections = new Map<number, readonly AutoMovieVector3Tuple[]>();
    const reach = (place: number, axis: 0 | 2, sign: number): number => {
      if (!sections.has(place)) sections.set(place, Array.from({ length: 120 }, (_, i) => leg.at(place, 3 * i)));
      return Math.max(...sections.get(place)!.map((point) => sign * point[axis]));
    };
    const back = (place: number): number => reach(place, 2, -1);
    const bows = (axis: 0 | 2, sign: number, places: readonly number[], ends?: readonly [number, number]): string =>
      places.map((at) => {
        const [a, b] = ends ?? [at - 0.1, at + 0.1];
        const share: number = (at - a) / (b - a);
        return (reach(at, axis, sign) - (1 - share) * reach(a, axis, sign) - share * reach(b, axis, sign)).toFixed(3);
      }).join(" ");
    console.log(name, edit || "as drawn",
      "back (mm)", bows(2, -1, [0.63, 0.66, 0.7, 0.75]),
      "front", bows(2, 1, [0.85, 0.905, 0.95], [0.8, 1.016]),
      "inside", bows(0, -1, [0.65, 0.7, 0.75, 0.8, 0.85, 0.9]),
      "back at the stations", form.stations.slice(1, 6).map(({ place }) => back(place).toFixed(2)).join(" "));
    // Where the four outlines stand from the thigh to the calf, and how much each turns there over a twentieth of a bone.
    for (const [side, axis, sign] of [["inside", 0, -1], ["outside", 0, 1], ["front", 2, 1], ["back", 2, -1]] as const)
      console.log(`  ${side}`, KNEE.map((place) =>
        `${place.toFixed(2)} ${reach(place, axis, sign).toFixed(1)} (${(reach(place + 0.05, axis, sign) - 2 * reach(place, axis, sign) + reach(place - 0.05, axis, sign)).toFixed(1)})`).join(", "));
  }
}
