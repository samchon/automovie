import {
  AutoMovieArchetypeBird,
  AutoMovieArchetypeCar,
  AutoMovieArchetypeFish,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeQuadrupedEntity,
  AutoMovieArchetypeSnake,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionFlight,
  AutoMovieEngineMotionPath,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieArticulatedRig,
  IAutoMovieConstraintError,
  IAutoMovieEntity,
  IAutoMovieError,
  IAutoMovieLinkBody,
  IAutoMovieModelPart,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionError,
  IAutoMovieMotionLegged,
  IAutoMovieMotionPose,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionAircraft,
  AutoMovieMotionBird,
  AutoMovieMotionFish,
  AutoMovieMotionInvertebrate,
  AutoMovieMotionLegged,
  AutoMovieMotionMachine,
  AutoMovieMotionProp,
  AutoMovieMotionQuadruped,
  AutoMovieMotionRail,
  AutoMovieMotionRotorcraft,
  AutoMovieMotionSnake,
  AutoMovieMotionSpacecraft,
  AutoMovieMotionVehicle,
} from "@automovie/motions";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import type { IPlaygroundEntityLaw } from "../structures/IPlaygroundEntityLaw";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { PlaygroundMotionRefusal } from "./PlaygroundMotionRefusal";
import { playgroundSail } from "./playgroundSail";

/** Bind storable arguments to the public law and prepare its displayed model. */
export function playgroundEntityLaw(
  law: IPlaygroundEntityLaw,
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  end: number,
): playgroundEntityLaw.IPlan {
  const placed = (): IAutoMovieRigidTransform => playgroundEntityLaw.placement(object);
  const shape = (): IAutoMovieEntity => ({ ...AutoMovieEngineEntity.fromModel(model), id: object.subject });
  function motionFinding(
    error: IAutoMovieConstraintError & { axis?: string; feasible?: IAutoMovieError.IFeasible | null; cause?: string },
  ): IAutoMovieMotionError & { cause: string } {
    return {
      ...error, cause: error.cause ?? error.kind,
      domain: "motion", kind: "parameter", performer: object.subject, act: law.name, instance: 0,
      axis: error.axis ?? error.path, feasible: error.feasible ?? null,
      location: { point: placed().position, ...error.location, subject: object.subject },
    };
  }
  function drawResult<Link extends string>(
    result: IAutoMovieResult<IAutoMovieMotionEntityPlan<Link> | null, IAutoMovieMotionError | IAutoMovieConstraintError>,
    prepared?: IAutoMovieEntity.IPrepared<Link>,
    rest?: Readonly<Record<Link, IAutoMovieRigidTransform>>,
  ): playgroundEntityLaw.IPlan {
    const held: IAutoMovieRigidTransform | undefined = result.value === null || (!result.success && result.value.start >= end)
      ? result.value?.pose(result.value.start).root ?? placed() : undefined;
    const plan: playgroundEntityLaw.IPlan = held !== undefined
      ? { start: 0, end, instants: [], at: () => ({ root: held, parts: [] }) }
      : draw(model, result.value!, prepared, rest);
    return {
      ...plan,
      ...(result.success ? {} : { errors: result.errors.map((error) =>
        error.domain === "motion" ? error : motionFinding(error)) }),
      ...(result.warnings === undefined ? {} : { warnings: result.warnings.map((warning) =>
        warning.domain === "motion" ? warning : motionFinding(warning)) }),
    };
  }
  switch (law.name) {
    case "AutoMovieMotionAircraft.flight":
      return drawResult(AutoMovieMotionAircraft.flight({ ...law.params, entity: shape() }));
    case "AutoMovieMotionAircraft.along": {
      const { trajectory, ...input } = law.params;
      const route = AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
      if (!route.success) return drawResult(route);
      const flown = AutoMovieMotionAircraft.along({ ...input, entity: shape(), plan: route.value });
      return drawResult({ ...flown, warnings: [...(route.warnings ?? []), ...(flown.warnings ?? [])] });
    }
    case "AutoMovieMotionBird.flight":
      return drawResult(AutoMovieMotionBird.flight({ ...law.params, entity: shape() }));
    case "AutoMovieMotionBird.bindWings": {
      const { course, wings } = law.params;
      const result = AutoMovieEngineMotionFlight.prepare(course);
      const bound = AutoMovieMotionBird.bindWings({ entity: shape(), wings }, result.value);
      const warnings = [...(result.warnings ?? []), ...(bound.warnings ?? [])];
      if (result.success) return drawResult({ ...bound, warnings });
      return drawResult({
        ...bound,
        success: false,
        errors: [
          ...result.errors,
          ...(bound.success ? [] : bound.errors),
        ],
        warnings,
      });
    }
    case "AutoMovieMotionBird.walk": {
      const { trajectory, ...input } = law.params;
      const road = AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
      if (!road.success) return drawResult(road);
      const bird = model as Parameters<typeof AutoMovieArchetypeBird.entity>[0];
      const entity: IAutoMovieEntity = {
        ...AutoMovieArchetypeBird.entity(bird),
        id: object.subject,
      };
      const prepared: IAutoMovieEntity.IPrepared = AutoMovieEngineEntity.prepare(entity);
      const rest = prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
      const knee: number = rest.leftKnee!.position.y;
      const result = AutoMovieMotionBird.walk({
        ...input, entity, trajectory: road.value,
        body: { withers: knee, hip: knee }, reference: knee,
      });
      return drawResult({
        ...result, value: result.value?.plan ?? null,
        warnings: [...(road.warnings ?? []), ...(result.warnings ?? [])],
      }, prepared, rest);
    }
    case "AutoMovieMotionRotorcraft.autorotate":
      return draw(model, unwrap(AutoMovieMotionRotorcraft.autorotate({ ...law.params, entity: shape() })));
    case "AutoMovieMotionFish.bodyTailPose": {
      const { tailAmplitude, frequency, start, end } = law.params;
      const entity: IAutoMovieEntity = shape();
      const prepared: IAutoMovieEntity.IPrepared = AutoMovieEngineEntity.prepare(entity);
      const { length, hinges, links, restLinks } = chain(model, prepared, AutoMovieArchetypeFish.SEGMENTS);
      return drawResult(AutoMovieMotionFish.bodyTailPose({
        entity, placement: placed(), hinges, links, frequency, start, end,
        wavelength: length,
        amplitude: (distance: number): number => tailAmplitude * length * (distance / length) ** 2,
      }), prepared, restLinks);
    }
    case "AutoMovieMotionSnake.serpentinePose": {
      const entity: IAutoMovieEntity = shape();
      const prepared: IAutoMovieEntity.IPrepared = AutoMovieEngineEntity.prepare(entity);
      const { length, hinges, links, restLinks } = chain(model, prepared, AutoMovieArchetypeSnake.SEGMENTS);
      return drawResult(AutoMovieMotionSnake.serpentinePose({
        ...law.params, entity, placement: placed(), hinges, links,
        wavelength: law.params.wavelength * length,
      }), prepared, restLinks);
    }
    case "AutoMovieMotionProp.articulate":
      return drawResult(AutoMovieMotionProp.articulate({ ...law.params, entity: shape(), placement: placed() }));
    case "AutoMovieMotionProp.vegetationPose":
      return drawResult(AutoMovieMotionProp.vegetationPose({ ...law.params, entity: shape(), placement: placed() }));
    case "AutoMovieMotionProp.vegetationSiblingPose":
      return drawResult(AutoMovieMotionProp.vegetationSiblingPose({ ...law.params, entity: shape(), placement: placed() }));
    case "AutoMovieMotionProp.roll":
      return drawResult(AutoMovieMotionProp.roll({ ...law.params, entity: shape() }));
    case "AutoMovieMotionProp.slide":
      return drawResult(AutoMovieMotionProp.slide({ ...law.params, entity: shape() }));
    case "AutoMovieMotionProp.spinDown": {
      const disc = SceneArchetype.physical(model);
      const { diameter, thickness } = disc.dimensions;
      if (diameter === undefined || thickness === undefined)
        throw new Error("Spin-down needs the disc's measured diameter and thickness");
      return drawResult(AutoMovieMotionProp.spinDown({
        entity: shape(), motion: {
          ...law.params.motion, radius: diameter / 2, thickness, mass: disc.properties.mass,
        },
      }));
    }
    case "AutoMovieMotionProp.flutter":
      return drawResult(AutoMovieMotionProp.flutter({ ...law.params, entity: shape() }));
    case "AutoMovieMotionProp.flutterInWind":
      return drawResult(AutoMovieMotionProp.flutterInWind({ ...law.params, entity: shape() }));
    case "AutoMovieMotionMachine.stroke":
      return drawResult(AutoMovieMotionMachine.stroke({ ...law.params, entity: shape(), placement: placed() }));
    case "AutoMovieMotionRail.tram": {
      const { path, run, length } = law.params;
      const prepared = PlaygroundConstraintRefusal.read(
        AutoMovieEngineMotionPath.prepare(path),
        object.subject,
      );
      return drawResult(AutoMovieMotionRail.tram({
        path: prepared,
        run,
        car: { entity: shape(), length, mount: { ...ORIGIN, position: { x: 0, y: 0, z: -length / 2 } } },
      }));
    }
    case "AutoMovieMotionSail.steady":
    case "AutoMovieMotionSail.turn":
    case "AutoMovieMotionSail.plane":
      return draw(model, playgroundSail(law, model, placed(), end));
    case "AutoMovieMotionSpacecraft.launch":
      return draw(model, unwrap(AutoMovieMotionSpacecraft.launch({ ...law.params, entity: shape() })));
    case "AutoMovieMotionSpacecraft.land":
      return draw(model, unwrap(AutoMovieMotionSpacecraft.land({ ...law.params, entity: shape() })));
    case "AutoMovieMotionSpacecraft.slew":
      return draw(model, unwrap(AutoMovieMotionSpacecraft.slew({ ...law.params, entity: shape() })));
    case "AutoMovieMotionSpacecraft.dock":
      return draw(model, unwrap(AutoMovieMotionSpacecraft.dock({ ...law.params, entity: shape() })));
    case "AutoMovieMotionSpacecraft.orbit":
      return draw(model, unwrap(AutoMovieMotionSpacecraft.orbit({ ...law.params, entity: shape() })));
    case "AutoMovieMotionSpacecraft.orbitFromState":
      return draw(model, unwrap(AutoMovieMotionSpacecraft.orbitFromState({ ...law.params, entity: shape() })));
    case "AutoMovieMotionVehicle.drift":
    case "AutoMovieMotionVehicle.skid":
    case "AutoMovieMotionVehicle.handbrakeTurn": {
      if (object.producer !== "createCar") throw new Error(`${law.name} needs a car`);
      const car = model as Parameters<typeof AutoMovieArchetypeCar.vehicle>[0];
      const vehicle = AutoMovieArchetypeCar.vehicle(car);
      const trajectory = PlaygroundConstraintRefusal.read(
        AutoMovieEngineMotionTrajectoryPlanner.plan(law.params.trajectory),
        object.subject,
      );
      const props = { entity: shape(), vehicle, trajectory };
      const result = law.name === "AutoMovieMotionVehicle.drift"
        ? AutoMovieMotionVehicle.drift({ ...props, slide: law.params.slide })
        : law.name === "AutoMovieMotionVehicle.skid"
          ? AutoMovieMotionVehicle.skid({ ...props, slide: law.params.slide })
          : AutoMovieMotionVehicle.handbrakeTurn({ ...props, slide: law.params.slide });
      return draw(model, PlaygroundConstraintRefusal.read(result, object.subject));
    }
    case "AutoMovieMotionInvertebrate.insectWings": {
      const { wings, end } = law.params;
      const result = AutoMovieMotionInvertebrate.insectWings(wings);
      if (!result.success) return drawResult(result);
      const root: IAutoMovieRigidTransform = placed();
      return draw(model, {
        entity: shape(), start: 0, end, cycles: [], instants: [],
        pose: (seconds: number): IAutoMovieMotionPose => {
          // Both stock hinges have positive rearward travel, while the stroke
          // kernel reports forward sweep as positive.
          const sweep: number = result.value.at(Math.min(end, seconds)).sweep;
          return { root, links: {}, travels: { leftWing: -sweep, rightWing: -sweep } };
        },
        rate: () => null,
      });
    }
    case "AutoMovieMotionLegged.pose":
      return quadruped(model, object.subject, (input) =>
        AutoMovieMotionLegged.pose({ ...input, ...law.params }),
      );
    case "AutoMovieMotionQuadruped.sit":
      return quadruped(model, object.subject, (input) =>
        AutoMovieMotionQuadruped.sit({ ...input, ...law.params }),
      );
    case "AutoMovieMotionQuadruped.stand":
      return quadruped(model, object.subject, (input) =>
        AutoMovieMotionQuadruped.stand({ ...input, ...law.params }),
      );
    case "AutoMovieMotionQuadruped.attend":
      return quadruped(model, object.subject, (input) =>
        AutoMovieMotionQuadruped.attend({ ...input, ...law.params }),
      );
    case "AutoMovieMotionQuadruped.shake":
      return quadruped(model, object.subject, (input) =>
        AutoMovieMotionQuadruped.shake({ ...input, ...law.params }),
      );
    default:
      throw new Error(`Unknown entity law: ${JSON.stringify(law)}`);
  }
}

export namespace playgroundEntityLaw {
  /** Prepare the named display channels of an admitted entity plan. */
  export const bind = draw;

  /** The prepared motion and its model-local articulated parts. */
  export interface IPlan {
    start: number;
    end: number;
    instants: readonly IAutoMovieMotionEntityPlan.IInstant[];
    /** Findings produced while preparing the shown entity motion. */
    errors?: readonly IAutoMovieMotionError[];
    warnings?: readonly IAutoMovieMotionError[];
    at: (seconds: number) => ISample;
  }

  /** The root in the world and each driven part relative to the model. */
  export interface ISample {
    root: IAutoMovieRigidTransform;
    parts: readonly IAutoMovieModelPart[];
  }

  /** A staged object's rigid root placement. */
  export function placement(object: IPlaygroundComposition.IObject): IAutoMovieRigidTransform {
    return {
      position: { x: object.x, y: object.y ?? 0, z: object.z },
      rotation: object.rotation ?? yaw(object.yaw),
    };
  }
}

const yaw = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function draw<Link extends string>(
  model: SceneArchetype.Model,
  plan: IAutoMovieMotionEntityPlan<Link>,
  prepared?: IAutoMovieEntity.IPrepared<Link>,
  restLinks?: Readonly<Record<Link, IAutoMovieRigidTransform>>,
): playgroundEntityLaw.IPlan {
  const links: Map<Link, IAutoMovieArticulatedRig.IBone<Link>> = new Map(
    plan.entity.rig.bones.map((bone) => [bone.bone, bone]),
  );
  const moved: Map<Link, boolean> = new Map();
  const driven = (id: Link): boolean => {
    const previous: boolean | undefined = moved.get(id);
    if (previous !== undefined) return previous;
    const link: IAutoMovieArticulatedRig.IBone<Link> = links.get(id)!;
    const result: boolean = link.parent !== null &&
      (link.joint.type !== "fixed" || driven(link.parent));
    moved.set(id, result);
    return result;
  };
  const partIds: Set<string> = new Set(plan.entity.bodies
    .filter((body: IAutoMovieLinkBody<Link>): boolean => driven(body.link))
    .flatMap((body: IAutoMovieLinkBody<Link>): readonly string[] => body.parts));
  const parts: IAutoMovieModelPart[] = model.parts.filter((part) => partIds.has(part.id));
  let drawParts: ((pose: IAutoMovieMotionPose<Link>) => readonly IAutoMovieModelPart[]) | undefined;
  if (parts.length !== 0) {
    const admitted: IAutoMovieEntity.IPrepared<Link> = prepared ?? AutoMovieEngineEntity.prepare(plan.entity);
    const project = AutoMovieEngineEntity.prepareDrawFromLinks(
      { ...model, parts },
      admitted.entity,
      restLinks ?? admitted.pose({ root: ORIGIN, links: {}, travels: {} }).links,
    );
    drawParts = (pose): readonly IAutoMovieModelPart[] =>
      project(admitted.pose({ root: ORIGIN, links: pose.links, travels: pose.travels }).links).parts;
  }
  return {
    start: plan.start,
    end: plan.end,
    instants: plan.instants,
    at: (seconds: number): playgroundEntityLaw.ISample => {
      const pose: IAutoMovieMotionPose<Link> = plan.pose(seconds);
      return {
        root: pose.root,
        parts: drawParts?.(pose) ?? [],
      };
    },
  };
}

type IPlanResult<Link extends string> =
  | { success: true; plan: IAutoMovieMotionEntityPlan<Link> }
  | { success: true; value: IAutoMovieMotionEntityPlan<Link> }
  | IRefusal;

interface IRefusal {
  success: false;
  axis: string;
  reason?: string;
  fix: string;
}

function unwrap<Link extends string>(result: IPlanResult<Link>): IAutoMovieMotionEntityPlan<Link> {
  if (!result.success) throw refusal(result);
  return "plan" in result ? result.plan : result.value;
}

function refusal(result: IRefusal): Error {
  return new Error([result.axis, result.reason, result.fix].filter(Boolean).join(": "));
}

function chain(model: SceneArchetype.Model, prepared: IAutoMovieEntity.IPrepared, count: number): {
  length: number;
  hinges: string[];
  links: number[];
  restLinks: Readonly<Record<string, IAutoMovieRigidTransform>>;
} {
  const length: number = model.dimensions.length!;
  const hinges: string[] = Array.from({ length: count - 1 }, (_, i): string => `segment${i + 1}`);
  const restLinks = prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
  const stations: number[] = [0, ...hinges.map((name) => restLinks[name]!.position.z), -length];
  return { length, hinges, links: stations.slice(1).map((z, i) => stations[i]! - z), restLinks };
}

type IQuadrupedInput = Pick<
  IAutoMovieMotionLegged.IPose<string, string, AutoMovieQuadrupedLink>,
  "entity" | "table" | "body"
>;

function quadruped(
  model: SceneArchetype.Model,
  subject: string,
  plan: (input: IQuadrupedInput) => IAutoMovieResult<
    IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink>, IAutoMovieMotionError
  >,
): playgroundEntityLaw.IPlan {
  const animal = SceneArchetype.physical(model);
  const entity: IAutoMovieEntity<AutoMovieQuadrupedLink> = {
    ...AutoMovieArchetypeQuadrupedEntity.of(animal, { pelvis: true }),
    id: subject,
  };
  const prepared = AutoMovieEngineEntity.prepare(entity);
  const rest = prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
  const result = plan({
    entity,
    table: AutoMovieArchetypeQuadruped.species(animal).table,
    body: {
      withers: animal.dimensions.withersHeight!,
      hip: rest.leftHindFemur.position.y,
      mass: animal.properties.mass,
    },
  });
  return draw(model, PlaygroundMotionRefusal.read(result), prepared, rest);
}
