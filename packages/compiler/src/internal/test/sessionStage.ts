import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";

import { TRIAL_ORIGIN } from "./trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "./trial/TRIAL_WORLD";
import { atMoment } from "./trial/atMoment";
import { baseOf } from "./trial/baseOf";
import { createBlockRig } from "./trial/createBlockRig";
import { meetAt } from "./trial/meetAt";
import { momentAt } from "./trial/momentAt";
import { offsetFrom } from "./trial/offsetFrom";
import { onBody } from "./trial/onBody";
import { placeBody } from "./trial/placeBody";
import { placeGround } from "./trial/placeGround";
import { spanOf } from "./trial/spanOf";
import { stageLimbWalk } from "./trial/stageLimbWalk";
import { turnBy } from "./trial/turnBy";

/** The walking, falling and stationary inputs, shared by the two versions of the session benchmark. */
export function sessionStage(input: string): IAutoMovieStaging {
  if (input === "solid" || input === "stick") return drop(input);
  if (input.startsWith("still")) return manyStill(Number(input.slice(5))).staging;
  return stageLimbWalk("flat", input === "hold" ? "hold" : "walk");
}

const drop = (law: "solid" | "stick"): IAutoMovieStaging => {
  const walk = stageLimbWalk("flat", "walk");
  const box = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return {
    ...walk,
    bodies: [...walk.bodies, placeBody("box", box, { place: { position: { x: 5, y: 1.5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } })],
    statements: [...walk.statements, { type: "meeting", id: "lands", during: spanOf(atMoment("begin")), a: { bodies: ["ground"] }, b: { bodies: ["box"] }, law: { type: law } }],
  };
};

/** Boxes that stand beside each other and never move. */
function manyStill(count: number): { readonly staging: IAutoMovieStaging } {
  const under = { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("z", 180) };
  const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [{ id: "under", frame: under, patch: { x: 0.1, z: 0.1 } }] });
  const places = Array.from({ length: count }, (_, i) => ({ position: { x: i - count / 2, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation }));
  return { staging: {
    ...TRIAL_SETTING, id: "many", end: atMoment("end"),
    bodies: [placeGround(), ...places.map((place, i) => placeBody(`box${i}`, rig, { place: { ...place, position: { ...place.position, y: 0.1 } } }))],
    statements: [
      momentAt("begin", 0), momentAt("end", 2),
      ...places.flatMap((place, i): IAutoMovieStagingStatement[] => [
        baseOf(`keeps${i}`, `box${i}`, spanOf(atMoment("begin")), [], { root: { in: TRIAL_WORLD, keys: [{ at: atMoment("begin"), place: { ...place, position: { ...place.position, y: 0.1 } } }] } }),
        meetAt(`stands${i}`, spanOf(atMoment("begin")), offsetFrom(onBody("ground", "floor"), place.position), onBody(`box${i}`, "under")),
      ]),
    ],
  } };
}
