import { AutoMovieGeometrySolidVector } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { projectHumanRelief } from "./projectHumanRelief";

/**
 * The ulna emerges distal to the elbow tape. The fold enters from the
 * opposite side above that tape. Neither round crosses the measured ring.
 * The thumb pad starts beyond the carpal transition on the palm's own axis.
 *
 * ESTIMATE. Give the hard facet one fifth of the olecranon's projection
 * and the crease half that depth. The pad's crest is one eighth of the
 * thenar relief scaled by the local half thickness. Keep the fold wide
 * across the flexors and the two raised ridges within their muscle beds.
 */
export function sketchHumanArmRelief(
  arm: IHumanLimbTube, palm: IHumanLimbTube, elbowBreadth: number, palmOrigin: number,
  armForm: IHumanLimbForm = HUMAN_ARM_FORM, palmForm: IHumanLimbForm = HUMAN_PALM_FORM,
): Readonly<Record<string, IHumanSkinSketch>> {
  const bone = armForm.swellings.olecranon ?? HUMAN_ARM_FORM.swellings.olecranon!;
  const fold = armForm.swellings.elbowHollow ?? HUMAN_ARM_FORM.swellings.elbowHollow!;
  const pad = palmForm.swellings.thenar ?? HUMAN_PALM_FORM.swellings.thenar!;
  const joint: number = arm.rest?.stations.find(({ girth }) => girth.elbowCircumference === 1)?.place
    ?? armForm.stations.find(({ girth }) => girth.elbowCircumference === 1)?.place ?? 2;
  const height: number = elbowBreadth * bone.height / 5;
  const thickness: number = AutoMovieGeometrySolidVector.distance(palm.at(pad.place, 90), palm.at(pad.place, 270));
  const thenar: IHumanSkinSketch = projectHumanRelief(palm,
    [Math.max(pad.place - pad.above, palm.reach.band?.to ?? palm.reach.from), pad.place + pad.below, pad.place],
    pad.direction, pad.width, thickness * pad.height / 16, -pad.width / 2);
  return {
    olecranon: projectHumanRelief(arm, [joint, joint + bone.below, bone.place], bone.direction, bone.width / 2, height),
    cubitalCrease: projectHumanRelief(arm, [joint - fold.above / 2, joint],
      fold.direction, fold.width, -height / 2, fold.width / 2),
    thenarPad: {
      ...thenar,
      relief: { ...thenar.relief!, place: palmOrigin + thenar.relief!.place },
    },
  };
}
