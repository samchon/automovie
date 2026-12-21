import { GALLERY_GAITS } from "./GALLERY_ANIMALS";
﻿import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

/** The pair enters at a walk, covers 3.6 m in 4.5 seconds, then takes one
 * second to stop over the last 40 cm. */
const WALK: number = 0.8;
const RUN: NonNullable<IPlaygroundComposition.IObject["trajectory"]> = {
  at: 0,
  startSpeed: WALK,
  cruise: WALK,
  deceleration: WALK,
  legs: [{ kind: "straight", length: 4 }],
};

/** Carter 161 has a half-metre deck. The axle starts two metres before centre. */
const CHARIOT: IPlaygroundComposition.IObject = {
  ...SceneBuild.object("chariot", "createChariot", undefined, 0, -2, 0, 0, {
    model: "carter161",
    withersHeight: 1.6,
  }),
  trajectory: RUN,
};
const MODEL: SceneArchetype.Model = SceneArchetype.model(CHARIOT);
const DECK: IAutoMovieVector3 = MODEL.affordance("floor").frame.translation;
const POLE: IAutoMovieVector3 = MODEL.affordance("coupling").frame.translation;

/** The pole head runs between the two shoulder stations. On a straight
 * the axle and both horses cover identical distances at every second. */
function wheeler(subject: string, x: number): IPlaygroundComposition.IObject {
  const shoulder: number = AutoMovieArchetypeHorse.BODY.lengths.trunk * POLE.y / 2;
  return {
    ...SceneBuild.object(subject, "createHorse", undefined, x, CHARIOT.z + POLE.z - shoulder, 0, 0, {
      tack: "harness",
      withersHeight: POLE.y,
    }),
    gait: GALLERY_GAITS.equine,
    trajectory: RUN,
  };
}

/** The driver stands on the moving deck and rides through the halt. */
export const SCENE_CHARIOT_DRIVE: IScene = SceneBuild.scene(
  {
    id: "chariot-drive",
    title: "A pair at the walk",
    summary: "The driver settles on the platform as the pair walks forward and comes to a halt.",
    setting: "ride",
    roles: { driver: "charioteer" },
    needs: [],
  },
  "chariot-drive",
  [{
    ...SceneBuild.person("driver", "f1", 0, CHARIOT.z + DECK.z - 0.1, 0, [
      SceneBuild.act("ride", { carrier: CHARIOT.subject, deck: "floor", duration: 1.5, sway: 0 }),
      SceneBuild.act("ride", { carrier: CHARIOT.subject, duration: 4.5, sway: 0 }),
    ]),
    y: DECK.y,
  }],
  [CHARIOT, wheeler("near", 0.6), wheeler("off", -0.6)],
);
