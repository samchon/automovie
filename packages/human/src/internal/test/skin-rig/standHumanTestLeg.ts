import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_LEG_FORM } from "../../profile-loft/limb/HUMAN_LEG_FORM";
import type { IHumanLimbForm } from "../../profile-loft/limb/IHumanLimbForm";
import type { IHumanLimbTube } from "../../profile-loft/limb/IHumanLimbTube";
import { leadHumanShin } from "../../profile-loft/limb/leadHumanShin";
import { padHumanStation } from "../../profile-loft/limb/padHumanStation";
import { prepareHumanLimbTube } from "../../profile-loft/limb/prepareHumanLimbTube";
import { HUMAN_TEST_LEGS } from "./HUMAN_TEST_LEGS";

type Leg = (typeof HUMAN_TEST_LEGS)[keyof typeof HUMAN_TEST_LEGS];

/** Leg on upright bones, without the hip over it. */
export function standHumanTestLeg(
  source: keyof typeof HUMAN_TEST_LEGS | Leg, form: IHumanLimbForm = HUMAN_LEG_FORM,
): IHumanLimbTube {
  const body = typeof source === "string" ? HUMAN_TEST_LEGS[source] : source;
  const joints: AutoMovieVector3Tuple[] = [0.537, 0.286, 0.037].map((share) => [85, share * body.stature, 0]);
  const stations = leadHumanShin(form.stations.map((station) => padHumanStation(station, body)), form.swellings.tibialTuberosity!.place, body);
  return prepareHumanLimbTube({ ...form, stations }, joints, [0, 0, 1], body);
}
