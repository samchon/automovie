import { AutoMovieCoreEntity, AutoMovieCoreMotionTrajectoryPlanner } from "@automovie/core";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import { AutoMovieArchetypeCart } from "@automovie/archetypes";

import type {
  IAutoMovieError,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionAnimalDraft,
  AutoMovieMotionFlock,
  AutoMovieMotionLegged,
  AutoMovieMotionRail,
  AutoMovieMotionTraffic,
  AutoMovieMotionVehicle,
} from "@automovie/motions";
import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundEntityGroupLaw } from "../structures/IPlaygroundEntityGroupLaw";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playMovement } from "./playMovement";
import { playgroundEntityLaw } from "./playgroundEntityLaw";
import { playgroundLeggedMove } from "./playgroundLeggedMove";

type Cart = Parameters<typeof AutoMovieArchetypeCart.towed>[0];

/** Prepare a group once and give each displayed subject its frame reader. */
export function playgroundEntityGroupLaw(
  law: IPlaygroundEntityGroupLaw,
  models: readonly SceneArchetype.Model[],
): IAutoMovieResult<readonly playgroundEntityLaw.IPlan[], IAutoMovieError, readonly (playgroundEntityLaw.IPlan | null)[] | null> {
  if (law.name === "AutoMovieMotionFlock.plan" || law.name === "AutoMovieMotionFlock.birds" ||
      law.name === "AutoMovieMotionFlock.school" || law.name === "AutoMovieMotionFlock.swarm")
    if (!Array.isArray(law.params.agents) || law.params.agents.length !== models.length)
      return PlaygroundConstraintRefusal.unavailable(
        law.subjects[0] ?? "composition", "entityMotion.groups.params.agents", law.params.agents,
        `${law.name} needs one agent per placed subject.`,
        "Describe one agent for each subject, in the same order.",
      );
  switch (law.name) {
    case "AutoMovieMotionAnimalDraft.prepare":
    case "AutoMovieMotionVehicle.tow": {
      if (models.length !== 2)
        return PlaygroundConstraintRefusal.unavailable(
          law.subjects[0] ?? "composition", "entityMotion.groups.subjects", law.subjects,
          "A tow needs a harnessed leader followed by one cart.",
          "Name the leader first and one towed cart second.",
        );
      const animal: SceneArchetype.Model = models[0]!;
      if (!playgroundEntityLaw.quadruped(animal))
        return PlaygroundConstraintRefusal.unavailable(
          law.subjects[0]!, "entityMotion.groups.subjects[0]", animal.id,
          "The tow leader needs a physical quadruped with its native gait.",
          "Use a harnessed quadruped as the first subject.",
        );
      const cart: Cart = models[1]! as Cart;
      const vehicle: ReturnType<typeof AutoMovieArchetypeCart.towed> =
        PlaygroundConstraintRefusal.located(AutoMovieArchetypeCart.towed(cart), law.subjects[1]!);
      const input: ReturnType<typeof playgroundLeggedMove.inputs> =
        playgroundLeggedMove.inputs(animal, law.params.trajectory, law.subjects[0]!);
      const noted: IAutoMovieError[] = [...(input.warnings ?? []), ...(vehicle.warnings ?? [])];
      if (!input.success) return {
        ...input, warnings: noted, errors: [...input.errors, ...(vehicle.success ? [] : vehicle.errors)],
      };
      const { move, prepared, restLinks } = input.value;
      const load = vehicle.success
        ? { entity: AutoMovieCoreEntity.fromModel(cart), vehicle: vehicle.value, site: "hitch" }
        : undefined;
      // A refused cart still leaves its independently playable leader in the preview.
      const movement: IAutoMovieMotionMovement = load === undefined
        ? AutoMovieMotionLegged.move(move)
        : law.name === "AutoMovieMotionAnimalDraft.prepare"
          ? AutoMovieMotionAnimalDraft.prepare({ animal: move, cart: load })
          : AutoMovieMotionVehicle.tow({ ...load, leader: AutoMovieMotionLegged.move(move) });
      const moved: ReturnType<typeof playMovement> = playMovement(movement);
      const [leading, trailing] = moved.value?.bodies ?? [];
      const warnings: IAutoMovieError[] = [...noted, ...(moved.warnings ?? [])];
      const leader: playgroundEntityLaw.IPlan | null = leading === undefined
        ? null
        : playgroundEntityLaw.bind(animal, { ...leading, entity: move.entity }, prepared, restLinks);
      const errors: IAutoMovieError[] = [
        ...(vehicle.success ? [] : vehicle.errors),
        ...(moved.success ? [] : moved.errors.map((error): IAutoMovieError =>
          PlaygroundConstraintRefusal.placed(error, law.subjects[error.domain === "motion" ? 0 : 1]!))),
      ];
      if (errors.length > 0)
        return { success: false, warnings, errors, value: leader === null ? null : [leader, null] };
      return {
        success: true, warnings,
        value: [leader!, playgroundEntityLaw.bind(cart, { ...trailing!, entity: load!.entity })],
      };
    }
    case "AutoMovieMotionFlock.plan": {
      const { goal, ...params } = law.params;
      return play(AutoMovieMotionFlock.plan({
        ...params,
        ...(goal === undefined ? {} : { goal: {
          type: "placement",
          placement: { position: goal, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        } }),
      }), law.subjects[0] ?? "flock");
    }
    case "AutoMovieMotionFlock.birds": {
      const { guide, ...params } = law.params;
      return play(
        AutoMovieMotionFlock.birds({ ...params, guide: { type: "flight", ...guide } }),
        law.subjects[0] ?? "flock",
      );
    }
    case "AutoMovieMotionFlock.school":
      return play(AutoMovieMotionFlock.school(law.params), law.subjects[0] ?? "school");
    case "AutoMovieMotionFlock.swarm":
      return play(AutoMovieMotionFlock.swarm(law.params), law.subjects[0] ?? "swarm");
    case "AutoMovieMotionRail.train": {
      const { cars, ...trip } = law.params;
      if (cars.length !== models.length)
        return PlaygroundConstraintRefusal.unavailable(
          law.subjects[0] ?? "composition", "entityMotion.groups.params.cars", cars,
          "A train needs one set of dimensions per subject.",
          "Supply car dimensions in the same order as the placed subjects.",
        );
      return play(AutoMovieMotionRail.train({
        ...trip,
        cars: models.map((model, index) => {
          const dimensions = cars[index]!;
          return {
            ...dimensions,
            entity: AutoMovieCoreEntity.fromModel(model),
            mount: fromFront(dimensions.length),
          };
        }),
      }), law.subjects[0] ?? "train");
    }
    case "AutoMovieMotionTraffic.street": {
      const { lanes, vehicles, ...rest } = law.params;
      if (vehicles.length !== law.subjects.length ||
          vehicles.some((vehicle, index): boolean => vehicle.id !== law.subjects[index]))
        return PlaygroundConstraintRefusal.unavailable(
          law.subjects[0] ?? "composition", "entityMotion.groups.params.vehicles", vehicles.map(({ id }) => id),
          "Traffic drivers must name the subjects in their input order.",
          "Give each placed subject one vehicle with the same id, in matching order.",
        );
      const planned: AutoMovieMotionTraffic.IStreet["lanes"][number][] = [];
      const warnings: IAutoMovieError[] = [];
      const errors: IAutoMovieError[] = [];
      for (const [index, { trajectory, ...lane }] of lanes.entries()) {
        const route = PlaygroundConstraintRefusal.located(
          AutoMovieCoreMotionTrajectoryPlanner.plan(trajectory), `lanes[${index}]`,
        );
        warnings.push(...(route.warnings ?? []));
        if (route.success) planned.push({ ...lane, trajectory: route.value });
        else errors.push(...route.errors);
      }
      if (errors.length > 0) return { success: false, value: null, errors, warnings };
      const street = play(
        AutoMovieMotionTraffic.street({ ...rest, vehicles, lanes: planned }),
        law.subjects[0] ?? "traffic",
        (index: number): IAutoMovieRigidTransform => fromFront(vehicles[index]!.length),
      );
      return { ...street, warnings: [...warnings, ...(street.warnings ?? [])] };
    }
    default: {
      const saved = law as { name: string; subjects: string[] };
      return PlaygroundConstraintRefusal.unavailable(
        saved.subjects[0] ?? "composition", "entityMotion.groups.name", saved.name,
        "The saved group law is unavailable in this gallery.",
        "Choose an installed group law for these subjects.",
      );
    }
  }
}

/** Prepare a group movement and read each member's root in its model's frame. */
function play(
  movement: IAutoMovieMotionMovement,
  subject: string,
  mount?: (index: number) => IAutoMovieRigidTransform,
): IAutoMovieResult<readonly playgroundEntityLaw.IPlan[], IAutoMovieError, readonly playgroundEntityLaw.IPlan[] | null> {
  const moved: ReturnType<typeof playMovement> =
    PlaygroundConstraintRefusal.located(playMovement(movement), subject);
  const plans = ({ bodies }: IAutoMovieMotionMoved): playgroundEntityLaw.IPlan[] =>
    bodies.map((body, index) => fromRoot(body, mount?.(index)));
  return moved.success
    ? { ...moved, value: plans(moved.value) }
    : { ...moved, value: moved.value === null ? null : plans(moved.value) };
}

/** A model centred on its own length, placed by its front. */
function fromFront(length: number): IAutoMovieRigidTransform {
  return { position: { x: 0, y: 0, z: -length / 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function fromRoot(
  body: IAutoMovieMotionMoved.IBody,
  mount?: IAutoMovieRigidTransform,
): playgroundEntityLaw.IPlan {
  return {
    start: body.start,
    end: body.end,
    instants: body.instants,
    at: (seconds: number): playgroundEntityLaw.ISample => {
      const { root } = body.pose(seconds);
      return {
        root: mount === undefined ? root : AutoMovieGeometryRigidTransform.prepareCompose(root)(mount),
        parts: [],
      };
    },
  };
}
