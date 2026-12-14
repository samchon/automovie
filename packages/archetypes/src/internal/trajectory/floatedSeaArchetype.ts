import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeSea } from "../../core/AutoMovieArchetypeSea";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { motionSeaArchetype } from "./motionSeaArchetype";

/**
 * Place a level support on the sampled sea tangent, without posing the
 * support's own parts.
 */
export function floatedSeaArchetype(
  sea: AutoMovieArchetypeSea.ISea,
  level: IAutoMovieTransform,
  t: number,
): IAutoMovieTransform {
  const moved: AutoMovieArchetypeSea.IMotion = motionSeaArchetype(
    sea,
    level,
    t,
  );
  const tilt: IAutoMovieTransform["rotation"] =
    AutoMovieCoreQuaternion.multiply(
      pitchTurn(moved.pitch / AutoMovieArchetypeUnits.DEGREE),
      rollTurn(moved.roll / AutoMovieArchetypeUnits.DEGREE),
    );
  return {
    translation: {
      ...level.translation,
      y: level.translation.y + moved.heave,
    },
    rotation: AutoMovieCoreQuaternion.multiply(level.rotation, tilt),
    scale: { ...AutoMovieArchetypeFrame.UNIT },
  };
}

const pitchTurn = AutoMovieCoreQuaternion.prepareAxisAngle({
  x: -1,
  y: 0,
  z: 0,
});

const rollTurn = AutoMovieCoreQuaternion.prepareAxisAngle({
  x: 0,
  y: 0,
  z: 1,
});
