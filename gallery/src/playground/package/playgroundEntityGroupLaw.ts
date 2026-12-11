import { AutoMovieArchetypeCart } from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionFlight,
  AutoMovieEngineMotionPath,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineRigidTransform,
  type IAutoMovieEngineMotionPlan,
} from "@automovie/engine";
import type { IAutoMovieError, IAutoMovieResult, IAutoMovieMotionError, IAutoMovieMotionPose, IAutoMovieRigidTransform } from "@automovie/interface";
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
): IAutoMovieResult<readonly playgroundEntityLaw.IPlan[], IAutoMovieError, null> {
  switch (law.name) {
    case "AutoMovieMotionVehicle.tow": {
      if (models.length !== 2)
        throw new Error("A tow needs a harnessed leader followed by one cart");
      const horse = models[0]!;
      const towed = models[1]!;
      const walking = playgroundLeggedMove.prepare(
        SceneArchetype.physical(horse), law.params.trajectory, law.subjects[0]!,
      );
      if (!walking.success) return walking;
      const { plan, prepared, restLinks } = walking.value;
      const cart = towed as Parameters<typeof AutoMovieArchetypeCart.towed>[0];
      const vehicle = PlaygroundConstraintRefusal.located(AutoMovieArchetypeCart.towed(cart), law.subjects[1]!);
      if (!vehicle.success) return vehicle;
      const result = PlaygroundConstraintRefusal.located(AutoMovieMotionVehicle.tow({
        entity: AutoMovieEngineEntity.fromModel(cart),
        vehicle: vehicle.value,
        leader: AutoMovieEngineEntity.prepareReader(plan),
        site: "hitch",
        start: plan.start,
        end: plan.end,
      }), law.subjects[1]!);
      if (!result.success) return { ...result, value: null };
      return { ...result, value: [
        playgroundEntityLaw.bind(horse, plan, prepared, restLinks),
        playgroundEntityLaw.bind(cart, result.value),
      ] };
    }
    case "AutoMovieMotionFlock.plan": {
      const { goal, ...params } = law.params;
      const result = AutoMovieMotionFlock.plan({
        ...params,
        ...(goal === undefined ? {} : { goal: () => goal }),
      });
      const admitted = PlaygroundConstraintRefusal.located(result, law.subjects[0] ?? "flock");
      if (!admitted.success) return { ...admitted, value: null };
      return { ...admitted, value: admitted.value.agents.map((plan) => fromFrame(plan)) };
    }
    case "AutoMovieMotionFlock.birds": {
      const { guide, ...params } = law.params;
      const course = AutoMovieEngineMotionFlight.prepare(guide);
      const result = AutoMovieMotionFlock.birds({ ...params, guide: course.value });
      const subject = law.subjects[0] ?? "flock";
      const admitted = PlaygroundConstraintRefusal.located(result, subject);
      if (!admitted.success) return {
        ...admitted,
        value: null,
        errors: course.success ? admitted.errors : [...course.errors, ...admitted.errors],
      };
      const prepared = admitted.value.agents.map((plan) => fromFrame(plan));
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
      return { ...admitted, value: prepared };
    }
    case "AutoMovieMotionFlock.school": {
      const result = AutoMovieMotionFlock.school(law.params);
      const admitted = PlaygroundConstraintRefusal.located(result, law.subjects[0] ?? "school");
      if (!admitted.success) return { ...admitted, value: null };
      return { ...admitted, value: admitted.value.agents.map((plan) => fromFrame(plan)) };
    }
    case "AutoMovieMotionFlock.swarm": {
      const result = AutoMovieMotionFlock.swarm(law.params);
      const admitted = PlaygroundConstraintRefusal.located(result, law.subjects[0] ?? "swarm");
      if (!admitted.success) return { ...admitted, value: null };
      return { ...admitted, value: admitted.value.agents.map((plan) => fromFrame(plan)) };
    }
    case "AutoMovieMotionRail.train": {
      const { cars, path, run } = law.params;
      if (cars.length !== models.length)
        throw new Error("A train needs one set of dimensions per subject");
      const track = PlaygroundConstraintRefusal.located(
        AutoMovieEngineMotionPath.prepare(path),
        law.subjects[0] ?? "train",
      );
      if (!track.success) return { ...track, value: null };
      const result = AutoMovieMotionRail.train({
        path: track.value,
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
      const admitted = PlaygroundConstraintRefusal.located(result, law.subjects[0] ?? "train");
      if (!admitted.success) return { ...admitted, value: null };
      const { start, end, instants, at } = admitted.value;
      let previous: number | undefined;
      let poses: IAutoMovieMotionPose[] = [];
      const value = models.map((_model, index): playgroundEntityLaw.IPlan => ({
        start, end, instants,
        at: (seconds: number): playgroundEntityLaw.ISample => {
          if (previous !== seconds) {
            poses = at(seconds);
            previous = seconds;
          }
          return { root: poses[index]!.root, parts: [] };
        },
      }));
      return { ...admitted, value };
    }
    case "AutoMovieMotionTraffic.street": {
      const { lanes, vehicles, ...rest } = law.params;
      if (vehicles.some((vehicle, index): boolean => vehicle.id !== law.subjects[index]))
        throw new Error("Traffic drivers must name the subjects in their input order");
      const planned: Parameters<typeof AutoMovieMotionTraffic.street>[0]["lanes"][number][] = [];
      for (const [index, { trajectory, ...lane }] of lanes.entries()) {
        const route = PlaygroundConstraintRefusal.located(
          AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory), `lanes[${index}]`,
        );
        if (!route.success) return { ...route, value: null };
        planned.push({ ...lane, trajectory: route.value });
      }
      const admitted = PlaygroundConstraintRefusal.located(
        AutoMovieMotionTraffic.street({ ...rest, vehicles, lanes: planned }),
        law.subjects[0] ?? "traffic",
      );
      if (!admitted.success) return { ...admitted, value: null };
      const value = admitted.value.map((plan, index) => fromFrame(plan, {
        position: { x: 0, y: 0, z: -vehicles[index]!.length / 2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }));
      return { ...admitted, value };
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
