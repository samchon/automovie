import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieMotionMovement,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";

import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { ITake } from "../../takes/structures/ITake";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import type { IPlaygroundEntityLaw } from "../structures/IPlaygroundEntityLaw";
import { playMovement } from "./playMovement";
import { playgroundEntityLaw } from "./playgroundEntityLaw";

type Law = Extract<IPlaygroundEntityLaw, IFractureName>;

/** Declare a scenic drop that breaks where it lands, and draw its pieces. */
export function playgroundFracture(
  law: Law,
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  end: number,
  seed: string,
  compiler?: AutoMovieCompiler,
): IPreparedFracture {
  const { geometry, release, floor, friction, velocities, variation } = law.params;
  const initial = playgroundEntityLaw.placement(object);
  const random = AutoMovieGeometryRandom.createRandom(
    AutoMovieGeometryRandom.deriveSeed(seed, object.subject, law.name),
  );
  const drop: IAutoMovieMotionMovement = AutoMovieMotionProp.slide({
    model: playMovement.reference(object.subject),
    motion: {
      from: initial,
      velocity: { x: 0, y: 0, z: 0 },
      surface: {
        point: { x: initial.position.x, y: floor, z: initial.position.z },
        normal: { x: 0, y: 1, z: 0 },
      },
      start: release,
      end,
    },
  });
  const moved = playMovement(AutoMovieMotionProp.fractureSeparate({
    source: drop,
    time: "landing",
    geometry,
    end,
    floor,
    friction,
    velocities: velocities.map(({ x, z }, site) => {
      const speed: number = 1 + (2 * random.float(site) - 1) * variation;
      return { x: x * speed, z: z * speed };
    }),
  }), { roots: [model.declaration], compiler });
  function context<Finding extends IAutoMovieError>(error: Finding): Finding {
    const location = { point: initial.position, ...error.location, subject: error.location?.subject ?? object.subject };
    return error.domain === "motion"
      ? { ...error, performer: object.subject, location }
      : { ...error, location };
  }
  const errors: IAutoMovieError[] = moved.success ? [] : moved.errors.map(context);
  const warnings: IAutoMovieError[] = (moved.warnings ?? []).map(context);
  const layout = moved.value?.fracture?.layout(model.parts[0]?.material ?? null);
  if (!layout) {
    const carton = moved.value?.bodies.find(({ piece }) => piece === undefined);
    return {
      plan: {
        start: 0, end, instants: [], unrealized: true, errors, warnings,
        at: (time) => ({ root: carton?.pose(time).root ?? initial, parts: [] }),
      },
    };
  }

  const { impact, rests } = layout;
  const parts = [...layout.parts];
  return {
    fracture: moved.success
      ? { subject: object.subject, impact, parts }
      : { subject: object.subject, from: impact, parts },
    plan: {
      start: 0,
      end,
      instants: moved.success
        ? [
          { name: "release", time: release },
          { name: "fracture", time: impact },
          ...rests.flatMap((time, index) => time === null ? [] : [{ name: `shardRest${index + 1}`, time }]),
        ].sort((a, b) => a.time - b.time)
        : [],
      errors,
      warnings,
      at: (time) => layout.at(time),
    },
  };
}

interface IFractureName {
  name: "AutoMovieMotionProp.fracture";
}

interface IPreparedFracture {
  plan: playgroundEntityLaw.IPlan;
  fracture?: ITake.IFracture;
}
