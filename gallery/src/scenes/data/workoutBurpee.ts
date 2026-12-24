import { SceneBuild } from "./SceneBuild";

/** Four burpees. The athlete's own body decides the stations and the shapes. */
export function workoutBurpee(): SceneBuild.Action {
  return SceneBuild.act("burpee", {
    count: 4,
    footLift: 0.08,
    timing: {
      enter: 0.45, stretch: 0.30, lower: 0.25, hold: 0.12, press: 0.25,
      tuck: 0.30, drive: 0.25, fly: 0.26, absorb: 0.18, return: 0.21,
    },
  });
}
