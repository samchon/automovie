import { AutoMovieCoreEntity } from "@automovie/core";
import { AutoMovieGeometryRandom, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieModelPart,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieRigidTransform,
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
): IPreparedFracture {
  const { geometry, release, floor, friction, velocities, variation } = law.params;
  const initial = playgroundEntityLaw.placement(object);
  const random = AutoMovieGeometryRandom.createRandom(
    AutoMovieGeometryRandom.deriveSeed(seed, object.subject, law.name),
  );
  const drop: IAutoMovieMotionMovement = AutoMovieMotionProp.slide({
    entity: { ...AutoMovieCoreEntity.fromModel(model), id: object.subject },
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
  }));
  function context<Finding extends IAutoMovieError>(error: Finding): Finding {
    const location = { point: initial.position, ...error.location, subject: error.location?.subject ?? object.subject };
    return error.domain === "motion"
      ? { ...error, performer: object.subject, location }
      : { ...error, location };
  }
  const errors: IAutoMovieError[] = moved.success ? [] : moved.errors.map(context);
  const warnings: IAutoMovieError[] = (moved.warnings ?? []).map(context);
  const bodies: readonly IAutoMovieMotionMoved.IBody[] = moved.value?.bodies ?? [];
  const carton: IAutoMovieMotionMoved.IBody | undefined = bodies.find(({ piece }) => piece === undefined);
  const pieces = bodies.flatMap(({ piece, ...body }) => piece === undefined ? [] : [{
    body,
    part: {
      id: `fracture-${piece.site}`,
      name: null,
      geometry: { type: "mesh", mesh: piece.mesh },
      material: model.parts[0]?.material ?? null,
      attachedBone: null,
      transform: null,
    } satisfies IAutoMovieModelPart,
  }]);
  const whole = (time: number): IAutoMovieRigidTransform => carton?.pose(time).root ?? initial;
  if (pieces.length === 0)
    return {
      plan: {
        start: 0, end, instants: [], unrealized: true, errors, warnings,
        at: (time) => ({ root: whole(time), parts: [] }),
      },
    };

  const broken: number = pieces[0]!.body.start;
  const root: IAutoMovieRigidTransform = whole(broken);
  const relative = AutoMovieGeometryRigidTransform.prepareRelative(root);
  const parts: IAutoMovieModelPart[] = pieces.map(({ part }): IAutoMovieModelPart => part);
  const rests: number[] = pieces.map(({ body }): number =>
    body.instants.find(({ name }) => name === "rest")?.time ?? body.end);
  const settling: number = Math.max(...rests);
  function movingParts(time: number): IAutoMovieModelPart[] {
    return pieces.map(({ part, body }): IAutoMovieModelPart => {
      const { position: translation, rotation } = relative(body.pose(time).root);
      return { ...part, transform: { translation, rotation, scale: { x: 1, y: 1, z: 1 } } };
    });
  }
  // Every frame after the last piece stops has the same model-local transforms.
  const settled: IAutoMovieModelPart[] | undefined = settling < end ? movingParts(settling) : undefined;
  return {
    fracture: moved.success
      ? { subject: object.subject, impact: broken, parts }
      : { subject: object.subject, from: broken, parts },
    plan: {
      start: 0,
      end,
      instants: moved.success
        ? [
          { name: "release", time: release },
          { name: "fracture", time: broken },
          ...rests.map((time, index) => ({ name: `shardRest${index + 1}`, time })),
        ].sort((a, b) => a.time - b.time)
        : [],
      errors,
      warnings,
      at: (time: number): playgroundEntityLaw.ISample => {
        if (time < broken) return { root: whole(time), parts };
        return { root, parts: settled !== undefined && time >= settling ? settled : movingParts(time) };
      },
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
