import { AutoMovieCoreEntity } from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  type AutoMovieArchetype,
  AutoMovieArchetypeFish,
  AutoMovieArchetypeSnake,
} from "@automovie/archetypes";

import type {
  AutoMovieQuadrupedLink,
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieError,
  IAutoMovieLinkBody,
  IAutoMovieModelPart,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMovement,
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
  AutoMovieMotionQuadrupedGait,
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
import { playMovement } from "./playMovement";
import { playgroundSail } from "./playgroundSail";

/** Bind storable arguments to the public law and prepare its displayed model. */
export function playgroundEntityLaw(
  law: IPlaygroundEntityLaw,
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  end: number,
): playgroundEntityLaw.IPlan {
  const placed = (): IAutoMovieRigidTransform => playgroundEntityLaw.placement(object);
  const reference = playMovement.reference(object.subject);
  const shape = (): IAutoMovieEntity => ({ ...AutoMovieCoreEntity.fromModel(model), id: object.subject });
  function locate(finding: IAutoMovieError, at: IAutoMovieRigidTransform): IAutoMovieError {
    if (finding.domain !== "constraint") return finding;
    return {
      ...finding,
      location: {
        subject: object.subject,
        act: law.name,
        point: at.position,
        ...finding.location,
      },
    };
  }
  function drawResult<Link extends string>(
    result: IAutoMovieResult<IAutoMovieMotionEntityPlan<Link> | null, IAutoMovieError>,
    prepared?: IAutoMovieEntity.IPrepared<Link>,
    rest?: Readonly<Record<Link, IAutoMovieRigidTransform>>,
  ): playgroundEntityLaw.IPlan {
    const placedRoot = placed();
    const plan: playgroundEntityLaw.IPlan = result.value === null
      ? { start: 0, end, instants: [], unrealized: true, at: () => ({ root: placedRoot, parts: [] }) }
      : draw(model, result.value, prepared, rest);
    const frame = !result.success && plan.start >= end ? plan.at(plan.start) : undefined;
    return {
      ...plan,
      ...(frame === undefined ? {} : { start: 0, end, instants: [], unrealized: true as const, at: () => frame }),
      ...(result.success ? {} : { errors: result.errors.map((error) => locate(error, placedRoot)) }),
      ...(result.warnings === undefined ? {} : { warnings: result.warnings.map((warning) => locate(warning, placedRoot)) }),
    };
  }
  function requires(reason: string, fix: string): playgroundEntityLaw.IPlan {
    return drawResult(PlaygroundConstraintRefusal.unavailable(
      object.subject, "entityMotion.laws.subject", object.producer, reason, fix,
    ));
  }
  function play<Link extends string = string>(
    movement: IAutoMovieMotionMovement,
    noted: readonly IAutoMovieError[] = [],
    prepared?: IAutoMovieEntity.IPrepared<Link>,
    rest?: Readonly<Record<Link, IAutoMovieRigidTransform>>,
  ): playgroundEntityLaw.IPlan {
    const moved: ReturnType<typeof playMovement.rig> = playMovement.rig(movement, {
      roots: [playMovement.supplied(object.subject, model)],
    });
    return drawResult({
      ...moved,
      value: moved.value as IAutoMovieMotionEntityPlan<Link> | null,
      warnings: [...noted, ...(moved.warnings ?? [])],
    }, prepared, rest);
  }
  switch (law.name) {
    case "AutoMovieMotionAircraft.flight":
      return play(AutoMovieMotionAircraft.flight({ ...law.params, model: reference }));
    case "AutoMovieMotionAircraft.along":
      return play(AutoMovieMotionAircraft.along({ ...law.params, model: reference }));
    case "AutoMovieMotionBird.flight":
      return play(AutoMovieMotionBird.flight({ ...law.params, model: reference }));
    case "AutoMovieMotionBird.bindWings": {
      const { course, wings } = law.params;
      return play(AutoMovieMotionBird.bindWings({ model: reference, wings }, { type: "flight", ...course }));
    }
    case "AutoMovieMotionBird.walk": {
      if (object.producer !== "createBird")
        return requires("The walk needs a stock bird with two foot effectors.", "Place a createBird model as this subject.");
      const entity: IAutoMovieEntity = shape();
      const prepared: IAutoMovieEntity.IPrepared = AutoMovieCoreEntity.prepare(entity);
      const rest = prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
      const knee: number = rest.leftKnee!.position.y;
      return play(AutoMovieMotionBird.walk({
        ...law.params, model: reference, reference: knee,
      }), [], prepared, rest);
    }
    case "AutoMovieMotionRotorcraft.autorotate":
      return play(AutoMovieMotionRotorcraft.autorotate({ ...law.params, model: reference }));
    case "AutoMovieMotionFish.bodyTailPose": {
      if (object.producer !== "createFish")
        return requires("The tail pose needs a stock fish's segment chain.", "Place a createFish model as this subject.");
      const { tailAmplitude, frequency, start, end } = law.params;
      const entity: IAutoMovieEntity = shape();
      const prepared: IAutoMovieEntity.IPrepared = AutoMovieCoreEntity.prepare(entity);
      const { length, hinges, links, restLinks } = chain(model, prepared, AutoMovieArchetypeFish.SEGMENTS);
      let distance: number = 0;
      const amplitudes: number[] = [0, ...links.map((link: number): number => {
        distance += link;
        return tailAmplitude * length * (distance / length) ** 2;
      })];
      return play(AutoMovieMotionFish.bodyTailPose({
        model: reference, placement: placed(), hinges, links, frequency, start, end,
        wavelength: length, amplitudes,
      }), [], prepared, restLinks);
    }
    case "AutoMovieMotionSnake.serpentinePose": {
      if (object.producer !== "createSnake")
        return requires("The serpentine pose needs a stock snake's segment chain.", "Place a createSnake model as this subject.");
      const entity: IAutoMovieEntity = shape();
      const prepared: IAutoMovieEntity.IPrepared = AutoMovieCoreEntity.prepare(entity);
      const { length, hinges, links, restLinks } = chain(model, prepared, AutoMovieArchetypeSnake.SEGMENTS);
      return play(AutoMovieMotionSnake.serpentinePose({
        ...law.params, model: reference, placement: placed(), hinges, links,
        wavelength: law.params.wavelength * length,
      }), [], prepared, restLinks);
    }
    case "AutoMovieMotionProp.articulate":
      return play(AutoMovieMotionProp.articulate({ ...law.params, model: reference, placement: placed() }));
    case "AutoMovieMotionProp.vegetationPose":
      return play(AutoMovieMotionProp.vegetationPose({ ...law.params, model: reference, placement: placed() }));
    case "AutoMovieMotionProp.vegetationSiblingPose":
      return play(AutoMovieMotionProp.vegetationSiblingPose({ ...law.params, model: reference, placement: placed() }));
    case "AutoMovieMotionProp.roll":
      return play(AutoMovieMotionProp.roll({ ...law.params, model: reference }));
    case "AutoMovieMotionProp.slide":
      return play(AutoMovieMotionProp.slide({ ...law.params, model: reference }));
    case "AutoMovieMotionProp.spinDown": {
      const { diameter, thickness } = model.dimensions;
      if (!SceneArchetype.physical(model) || diameter === undefined || thickness === undefined)
        return requires(
          "Spin-down needs a physical disc's measured diameter and thickness.",
          "Place a disc that declares its mass, diameter and thickness.",
        );
      return play(AutoMovieMotionProp.spinDown({
        model: reference, motion: {
          ...law.params.motion, radius: diameter / 2, thickness, mass: model.properties.mass,
        },
      }));
    }
    case "AutoMovieMotionProp.flutter":
      return play(AutoMovieMotionProp.flutter({ ...law.params, model: reference }));
    case "AutoMovieMotionProp.flutterInWind":
      return play(AutoMovieMotionProp.flutterInWind({ ...law.params, model: reference }));
    case "AutoMovieMotionMachine.stroke":
      return play(AutoMovieMotionMachine.stroke({ ...law.params, model: reference, placement: placed() }));
    case "AutoMovieMotionRail.tram": {
      const { path, run, length } = law.params;
      return play(AutoMovieMotionRail.tram({
        path,
        run,
        car: { model: reference, length, mount: { ...ORIGIN, position: { x: 0, y: 0, z: -length / 2 } } },
      }));
    }
    case "AutoMovieMotionSail.steady":
    case "AutoMovieMotionSail.turn":
    case "AutoMovieMotionSail.plane": {
      const run = playgroundSail(law, model, placed(), end);
      return run.success ? play(run.value) : drawResult(run);
    }
    case "AutoMovieMotionSpacecraft.launch":
      return play(AutoMovieMotionSpacecraft.launch({ ...law.params, model: reference }));
    case "AutoMovieMotionSpacecraft.land":
      return play(AutoMovieMotionSpacecraft.land({ ...law.params, model: reference }));
    case "AutoMovieMotionSpacecraft.slew":
      return play(AutoMovieMotionSpacecraft.slew({ ...law.params, model: reference }));
    case "AutoMovieMotionSpacecraft.dock":
      return play(AutoMovieMotionSpacecraft.dock({ ...law.params, model: reference }));
    case "AutoMovieMotionSpacecraft.orbit":
      return play(AutoMovieMotionSpacecraft.orbit({ ...law.params, model: reference }));
    case "AutoMovieMotionSpacecraft.orbitFromState":
      return play(AutoMovieMotionSpacecraft.orbitFromState({ ...law.params, model: reference }));
    case "AutoMovieMotionVehicle.drift":
    case "AutoMovieMotionVehicle.skid":
    case "AutoMovieMotionVehicle.handbrakeTurn": {
      if (object.producer !== "createCar")
        return requires(`${law.name} needs a car.`, "Place a createCar model as this subject.");
      const props = { model: reference, trajectory: law.params.trajectory };
      return play(law.name === "AutoMovieMotionVehicle.drift"
        ? AutoMovieMotionVehicle.drift({ ...props, slide: law.params.slide })
        : law.name === "AutoMovieMotionVehicle.skid"
          ? AutoMovieMotionVehicle.skid({ ...props, slide: law.params.slide })
          : AutoMovieMotionVehicle.handbrakeTurn({ ...props, slide: law.params.slide }));
    }
    case "AutoMovieMotionInvertebrate.insectWings":
      return play({
        ...AutoMovieMotionInvertebrate.insectWings({
          ...law.params.wings, shoulders: { left: "leftWing", right: "rightWing" },
        }),
        model: reference,
        course: { type: "placement", placement: placed() },
        start: 0,
        end: law.params.end,
      });
    case "AutoMovieMotionLegged.pose":
    case "AutoMovieMotionQuadruped.sit":
    case "AutoMovieMotionQuadruped.stand":
    case "AutoMovieMotionQuadruped.attend":
    case "AutoMovieMotionQuadruped.shake": {
      if (!playgroundEntityLaw.quadruped(model))
        return requires(`${law.name} needs a physical quadruped.`, "Place a quadruped model with its native species and limbs.");
      return quadruped(model, object.subject, play, (input) => {
        switch (law.name) {
          case "AutoMovieMotionLegged.pose":
            return AutoMovieMotionLegged.pose({ ...input, ...law.params });
          case "AutoMovieMotionQuadruped.sit":
            return AutoMovieMotionQuadruped.sit({ ...input, ...law.params });
          case "AutoMovieMotionQuadruped.stand":
            return AutoMovieMotionQuadruped.stand({ ...input, ...law.params });
          case "AutoMovieMotionQuadruped.attend":
            return AutoMovieMotionQuadruped.attend({ ...input, ...law.params });
          case "AutoMovieMotionQuadruped.shake":
            return AutoMovieMotionQuadruped.shake({ ...input, ...law.params });
        }
      });
    }
    default:
      return drawResult(PlaygroundConstraintRefusal.unavailable(
        object.subject, "entityMotion.laws.name", (law as { name: string }).name,
        "The saved entity law is unavailable in this gallery.",
        "Choose an installed entity law for this subject.",
      ));
  }
}

export namespace playgroundEntityLaw {
  /** Whether the placed model is a four-legged animal's, with its dimensions. */
  export function quadruped(model: SceneArchetype.Model): model is AutoMovieArchetype<string, string> {
    return SceneArchetype.physical(model) && model.dimensions.withersHeight !== undefined &&
      AutoMovieCoreEntity.fromModel(model).profile === "quadruped";
  }

  /** Prepare the named display channels of an admitted entity plan. */
  export const bind = draw;

  /** The prepared motion and its model-local articulated parts. */
  export interface IPlan {
    start: number;
    end: number;
    instants: readonly IAutoMovieMotionEntityPlan.IInstant[];
    /** Findings produced while preparing the shown entity motion. */
    errors?: readonly IAutoMovieError[];
    warnings?: readonly IAutoMovieError[];
    /** A displayed fallback with no realized law interval. */
    unrealized?: true;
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

const yaw = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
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
    const admitted: IAutoMovieEntity.IPrepared<Link> = prepared ?? AutoMovieCoreEntity.prepare(plan.entity);
    const project = AutoMovieCoreEntity.prepareDrawFromLinks(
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

function chain(model: SceneArchetype.Model, prepared: IAutoMovieEntity.IPrepared, count: number): IAircraftRig {
  const length: number = model.dimensions.length!;
  const hinges: string[] = Array.from({ length: count - 1 }, (_, i): string => `segment${i + 1}`);
  const restLinks = prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
  const stations: number[] = [0, ...hinges.map((name) => restLinks[name]!.position.z), -length];
  return { length, hinges, links: stations.slice(1).map((z, i) => stations[i]! - z), restLinks };
}

type IQuadrupedInput = Pick<
  AutoMovieMotionLegged.IPose<string, string, AutoMovieQuadrupedLink>,
  "model" | "table"
>;

function quadruped(
  animal: AutoMovieArchetype<string, string>,
  subject: string,
  display: (movement: IAutoMovieMotionMovement) => playgroundEntityLaw.IPlan,
  declare: (input: IQuadrupedInput) => IAutoMovieMotionMovement,
): playgroundEntityLaw.IPlan {
  return display(declare({
    model: playMovement.reference(subject),
    table: AutoMovieMotionQuadrupedGait.TABLES[animal.archetype as AutoMovieMotionQuadrupedGait.Kind],
  }));
}

interface IAircraftRig {
  length: number;
  hinges: string[];
  links: number[];
  restLinks: Readonly<Record<string, IAutoMovieRigidTransform>>;
}
