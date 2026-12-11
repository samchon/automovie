import { AutoMovieArchetypeCart } from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionFlight,
  AutoMovieEngineMotionPath,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineRigidTransform,
  type IAutoMovieEngineMotionPlan,
} from "@automovie/engine";
import type { IAutoMovieMotionError, IAutoMovieMotionPose, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieMotionFlock, AutoMovieMotionRail, AutoMovieMotionTraffic, AutoMovieMotionVehicle } from "@automovie/motions";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundEntityGroupLaw } from "../structures/IPlaygroundEntityGroupLaw";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playgroundEntityLaw } from "./playgroundEntityLaw";
import { playgroundLeggedMove } from "./playgroundLeggedMove";

/** Prepare a group once and give each displayed subject its frame reader. */
export function playgroundEntityGroupLaw(
  law: IPlaygroundEntityGroupLaw,
  models: readonly SceneArchetype.Model[],
): readonly playgroundEntityLaw.IPlan[] {
  switch (law.name) {
    case "AutoMovieMotionVehicle.tow": {
      if (models.length !== 2)
        throw new Error("A tow needs a harnessed leader followed by one cart");
      const [horse, towed] = models as [SceneArchetype.Model, SceneArchetype.Model];
      const { plan, prepared, restLinks } = playgroundLeggedMove.prepare(
        SceneArchetype.physical(horse), law.params.trajectory, law.subjects[0]!,
      );
      const cart = towed as Parameters<typeof AutoMovieArchetypeCart.towed>[0];
      const result = AutoMovieMotionVehicle.tow({
        entity: AutoMovieEngineEntity.fromModel(cart),
        vehicle: AutoMovieArchetypeCart.towed(cart),
        leader: AutoMovieEngineEntity.prepareReader(plan),
        site: "hitch",
        start: plan.start,
        end: plan.end,
      });
      return [
        playgroundEntityLaw.bind(horse, plan, prepared, restLinks),
        playgroundEntityLaw.bind(cart, PlaygroundConstraintRefusal.read(result, law.subjects[1]!)),
      ];
    }
    case "AutoMovieMotionFlock.plan": {
      const { goal, ...params } = law.params;
      const result = AutoMovieMotionFlock.plan({
        ...params,
        ...(goal === undefined ? {} : { goal: () => goal }),
      });
      const admitted = PlaygroundConstraintRefusal.read(result, law.subjects[0] ?? "flock");
      return admitted.agents.map((plan) => fromFrame(plan));
    }
    case "AutoMovieMotionFlock.birds": {
      const { guide, ...params } = law.params;
      const course = AutoMovieEngineMotionFlight.prepare(guide);
      const result = AutoMovieMotionFlock.birds({ ...params, guide: course.value });
      const subject = law.subjects[0] ?? "flock";
      if (!result.success)
        throw PlaygroundConstraintRefusal.failure(subject,
          course.success ? result.errors : [...course.errors, ...result.errors]);
      const admitted = PlaygroundConstraintRefusal.read(result, subject);
      const prepared = admitted.agents.map((plan) => fromFrame(plan));
      if (!course.success && prepared[0] !== undefined) {
        const errors = course.errors.map((error): IAutoMovieMotionError => ({
          ...error,
          domain: "motion",
          kind: "reach",
          performer: subject,
          act: law.name,
          instance: 0,
          location: { ...error.location, subject },
        }));
        prepared[0] = { ...prepared[0], errors };
      }
      return prepared;
    }
    case "AutoMovieMotionFlock.school": {
      const result = AutoMovieMotionFlock.school(law.params);
      const admitted = PlaygroundConstraintRefusal.read(result, law.subjects[0] ?? "school");
      return admitted.agents.map((plan) => fromFrame(plan));
    }
    case "AutoMovieMotionFlock.swarm": {
      const result = AutoMovieMotionFlock.swarm(law.params);
      const admitted = PlaygroundConstraintRefusal.read(result, law.subjects[0] ?? "swarm");
      return admitted.agents.map((plan) => fromFrame(plan));
    }
    case "AutoMovieMotionRail.train": {
      const { cars, path, run } = law.params;
      if (cars.length !== models.length)
        throw new Error("A train needs one set of dimensions per subject");
      const track = PlaygroundConstraintRefusal.read(
        AutoMovieEngineMotionPath.prepare(path),
        law.subjects[0] ?? "train",
      );
      const result = AutoMovieMotionRail.train({
        path: track,
        run,
        cars: models.map((model, index) => {
          const dimensions = cars[index]!;
          return {
            ...dimensions,
            entity: AutoMovieEngineEntity.fromModel(model),
            mount: {
              position: { x: 0, y: 0, z: -dimensions.length / 2 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          };
        }),
      });
      const { start, end, instants, at } =
        PlaygroundConstraintRefusal.read(result, law.subjects[0] ?? "train");
      let previous: number | undefined;
      let poses: IAutoMovieMotionPose[] = [];
      return models.map((_model, index): playgroundEntityLaw.IPlan => ({
        start, end, instants,
        at: (seconds: number): playgroundEntityLaw.ISample => {
          if (previous !== seconds) {
            poses = at(seconds);
            previous = seconds;
          }
          return { root: poses[index]!.root, parts: [] };
        },
      }));
    }
    case "AutoMovieMotionTraffic.street": {
      const { lanes, vehicles, ...rest } = law.params;
      if (vehicles.some((vehicle, index): boolean => vehicle.id !== law.subjects[index]))
        throw new Error("Traffic drivers must name the subjects in their input order");
      const result = AutoMovieMotionTraffic.street({
        ...rest,
        vehicles,
        lanes: lanes.map(({ trajectory, ...lane }, index) => ({
          ...lane,
          trajectory: PlaygroundConstraintRefusal.read(
            AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory),
            `lanes[${index}]`,
          ),
        })),
      });
      const admitted = PlaygroundConstraintRefusal.read(result, law.subjects[0] ?? "traffic");
      return admitted.map((plan, index) => fromFrame(plan, {
        position: { x: 0, y: 0, z: -vehicles[index]!.length / 2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }));
    }
    default:
      throw new Error(`Unknown entity group law: ${JSON.stringify(law)}`);
  }
}

function fromFrame(
  plan: IAutoMovieEngineMotionPlan,
  mount?: IAutoMovieRigidTransform,
): playgroundEntityLaw.IPlan {
  return {
    start: plan.start,
    end: plan.end,
    instants: plan.instants.map(({ label, time }) => ({ name: label, time })),
    at: (seconds: number): playgroundEntityLaw.ISample => {
      const { transform } = plan.at(seconds);
      return {
        root: mount === undefined ? transform : AutoMovieEngineRigidTransform.prepareCompose(transform)(mount),
        parts: [],
      };
    },
  };
}
