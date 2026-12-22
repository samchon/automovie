import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitGuide } from "./IGaitGuide";
import type { IGaitMotion } from "./IGaitMotion";
import type { IMassState } from "./IMassState";
import { easeKnots } from "./easeKnots";
import { readMassPath } from "./readMassPath";

/** Prepare the reader of a root's reference path by the seconds of its plan. */
export function prepareGuide(guide: IGaitGuide): (second: number) => IGaitMotion {
  if (guide.type === "eased") return easeKnots(guide.knots);
  if (guide.type === "steps") return prepareSteps(guide);
  const { root, seconds } = guide;
  const sway: (second: number) => IMassState = guide.type === "leaning" ? prepareLean(guide) : prepareDraw(guide);
  return (second: number): IGaitMotion => {
    const { position, velocity }: IMassState = sway(Math3.clamp(second, 0, seconds));
    return { position: V.add(root.position, position), heading: root.heading, turning: 0,
      velocity: second >= 0 && second <= seconds ? velocity : { x: 0, y: 0, z: 0 } };
  };
}

function prepareSteps({ delay, path, heading, turns }: Extract<IGaitGuide, { type: "steps" }>): (second: number) => IGaitMotion {
  const read: (second: number) => IMassState = readMassPath(path);
  return (second: number): IGaitMotion => {
    const time: number = second - delay;
    if (time < 0) return { position: path.first.position, velocity: { x: 0, y: 0, z: 0 }, heading, turning: 0 };
    let faced: number = heading, turning: number = 0;
    for (const { leave, land, degrees } of turns) {
      const share: number = Math3.clamp((time - leave) / (land - leave), 0, 1);
      faced += degrees * Ease.smootherstep(share);
      turning += degrees * Ease.smootherstepRate(share) / (land - leave);
    }
    return { ...read(time), heading: faced, turning };
  };
}

/** The sum of the answers `x'' = -2 r x' - r^2 (x - lean)` to every onset. */
function prepareLean({ rate, onsets }: Extract<IGaitGuide, { type: "leaning" }>): (second: number) => IMassState {
  return (second: number): IMassState => {
    let position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 }, speed: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { second: from, velocity, lean } of onsets) {
      const time: number = second - from;
      if (time < 0) continue;
      const left: number = Math.exp(-rate * time);
      position = V.add(position, V.add(V.scale(velocity, time * left), V.scale(lean, 1 - (1 + rate * time) * left)));
      speed = V.add(speed, V.add(V.scale(velocity, (1 - rate * time) * left), V.scale(lean, rate ** 2 * time * left)));
    }
    return { position, velocity: speed };
  };
}

/** The pendulum `x'' = w^2 (x + lean)` from rest. */
function prepareDraw({ start, frequency, lean }: Extract<IGaitGuide, { type: "drawn" }>): (second: number) => IMassState {
  return (second: number): IMassState => {
    const angle: number = frequency * Math.max(0, second - start);
    return { position: V.scale(lean, Math.cosh(angle) - 1), velocity: V.scale(lean, frequency * Math.sinh(angle)) };
  };
}
