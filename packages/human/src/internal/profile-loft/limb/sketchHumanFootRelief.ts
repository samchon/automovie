import { AutoMovieGeometrySolidVector } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_FOOT_FORM } from "./HUMAN_FOOT_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { humanReliefPlaces } from "./humanReliefPlaces";
import { projectHumanRelief } from "./projectHumanRelief";

/**
 * Expose the tuberosity on the medial wall and hollow the arch below it.
 *
 * ESTIMATE. The broad navicular swelling and arch are on the standing
 * foot. The local facet carries half the swelling and the medial hollow
 * a quarter of the arch depth, both in units of the fitted half breadth.
 * The recess turns towards the sole and ends before the metatarsal pad.
 */
export function sketchHumanFootRelief(
  foot: IHumanLimbTube, form: IHumanLimbForm,
): Readonly<Record<string, IHumanSkinSketch>> {
  const { bone, arch, navicular, archRecess } = spans(form);
  const radius = (place: number): number => AutoMovieGeometrySolidVector.distance(foot.at(place, 0), foot.at(place, 180)) / 2;
  return {
    navicular: projectHumanRelief(foot, navicular,
      bone.direction, bone.width, radius(bone.place) * bone.height / 2),
    archRecess: projectHumanRelief(foot, archRecess,
      arch.direction, arch.width / 2, radius(arch.place) * arch.height / 4, -arch.width),
  };
}

export namespace sketchHumanFootRelief {
  /** The axial landmarks survive each heel fit. Only the selected fit needs the lofts. */
  export function places(form: IHumanLimbForm): number[] {
    const { navicular, archRecess } = spans(form);
    return humanReliefPlaces(navicular, archRecess);
  }
}

function spans(form: IHumanLimbForm) {
  const bone = form.swellings.navicular ?? HUMAN_FOOT_FORM.swellings.navicular!;
  const arch = form.swellings.archHollow ?? HUMAN_FOOT_FORM.swellings.archHollow!;
  const length: number = Math.min(bone.above, bone.below);
  return {
    bone, arch,
    navicular: [bone.place - length, bone.place + length, bone.place],
    archRecess: [arch.place - arch.above, arch.place + arch.below, arch.place],
  } as const;
}
