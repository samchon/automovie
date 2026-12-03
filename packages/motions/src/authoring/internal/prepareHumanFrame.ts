import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionFrame,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetPlace,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionFrameTargetWorn,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionTargetPoint,
  IAutoMovieMotionTargetShadow,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "../../compose/internal/HUMAN_TARGET_DEFAULTS";
import { prepareHumanTargetFallback } from "../../compose/internal/prepareHumanTargetFallback";
import { prepareResolveHumanTarget } from "../../compose/internal/prepareResolveHumanTarget";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFrameHeading } from "../../posture/internal/humanFrameHeading";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { prepareHumanCollidersCast } from "../../posture/internal/prepareHumanCollidersCast";
import { prepareOmitHumanLimbs } from "../../posture/internal/prepareOmitHumanLimbs";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";
import { HUMAN_BEHIND_HEAD_OUTSIDE } from "./HUMAN_BEHIND_HEAD_OUTSIDE";
import type { IHumanBehindHeadRay } from "./IHumanBehindHeadRay";
import type { IHumanFrameReader } from "./IHumanFrameReader";
import type { IHumanFrameSolves } from "./IHumanFrameSolves";
import { prepareFingersHumanBehindHead } from "./prepareFingersHumanBehindHead";
import { frameHumanSurface } from "./frameHumanSurface";
import {
  type HumanFrameBefore,
  type HumanFrameDelay,
  type HumanPostureAt,
  humanFrameScope,
  prepareHumanFramePosture,
  prepareHumanFrameScope,
} from "./humanFrameScope";
import { prepareFirstHumanBinding } from "./prepareFirstHumanBinding";
import { preparePointHumanLink } from "./preparePointHumanLink";
import { prepareHumanLapFrame } from "./prepareHumanLapFrame";
import { prepareHumanPresentedFrame } from "./prepareHumanPresentedFrame";
import { prepareRayHumanBehindHead } from "./prepareRayHumanBehindHead";
import { solveHumanFramePlaces } from "./solveHumanFramePlaces";
import { solveHumanCarryAbduction } from "./solveHumanCarryAbduction";
import { squareHumanFrameVector } from "./squareHumanFrameVector";

/*
 * A frame target prepared for a context: the places it names solved once and a
 * link's point taken once in the link's own frame, so a second only composes
 * what its readers give.
 *
 * Parameter context: The occurrence's context.
 * Parameter target: The frame target.
 * Parameter delay: Seconds another performer is read before the second.
 * Returns: The frame on the acting performer's posture so far (`before`), else
 * the carrier's under an overlay, else the entry's: its reader, on the
 * action's seconds.
 */
export function prepareHumanFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: HumanFrameDelay,
): (before?: HumanPostureAt) => IHumanFrameReader {
  return prepareFrame(context, target, delay);
}

function prepareFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: HumanFrameDelay,
): (before?: HumanFrameBefore) => IPreparedHumanFrameReader {
  const solves: IHumanFrameSolves = solveHumanFramePlaces(context, target);
  const entity: IEntityStage = prepareEntity(context, target, solves);
  const scoped: ReturnType<typeof prepareHumanFrameScope> =
    prepareHumanFrameScope(context, delay);
  const offset: number = context.offset;
  return (before?: HumanFrameBefore): IPreparedHumanFrameReader => {
    const supplied = scoped(before);
    const providers = new Map<
      string,
      AutoMovieEngineMotionFrame.IReader<HumanPostureAt>
    >();
    const scope: AutoMovieEngineMotionFrame.IScope<HumanPostureAt> = {
      actor: supplied.actor,
      reader: (
        subject: string,
      ): AutoMovieEngineMotionFrame.IReader<HumanPostureAt> => {
        const known = providers.get(subject);
        if (known !== undefined) return known;
        const bound = supplied.reader(subject);
        providers.set(subject, bound);
        return bound;
      },
    };
    const read: IEntityReader = entity({ before, scope, delay: delay ?? 0 });
    const at = prepareFirstHumanBinding(() => bindTransform(scope, read));
    const sample = prepareFirstHumanBinding(() => {
      const motion = AutoMovieEngineMotionFrame.prepareSample(scope, read.shape);
      return motion(read.fixed ?? read.at);
    });
    return {
      at: (t: number, input?: HumanPostureAt): IAutoMovieRigidTransform =>
        at()(offset + t, input),
      sample: (t: number, input?: HumanPostureAt): IAutoMovieMotionFrameSample =>
        sample()(offset + t, input),
    };
  };
}

/*
 * A frame read without the action's evolving posture. Named providers are
 * first bound at a requested second, and stay bound for this reader.
 */
export function prepareExternalHumanFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: number,
): IHumanFrameReader {
  const read: () => IHumanFrameReader = prepareFirstHumanBinding(
    (): IHumanFrameReader => prepareHumanFrame(context, target, delay)(),
  );
  if (isWorldTree(target)) return read();
  return {
    at: (t: number): IAutoMovieRigidTransform => read().at(t),
    sample: (t: number): IAutoMovieMotionFrameSample => read().sample(t),
  };
}

/*
 * A target read against the posture reader supplied to each evaluation.
 * The engine passes that reader through to the actor at each sampled second.
 */
export function prepareLiveHumanFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: HumanFrameDelay,
): IHumanLiveFrameReader {
  const bind = prepareFrame(context, target, delay);
  const read: () => IPreparedHumanFrameReader = prepareFirstHumanBinding(() =>
    bind("live"),
  );
  return {
    at: (before, t): IAutoMovieRigidTransform => read().at(t, before),
    sample: (before, t): IAutoMovieMotionFrameSample =>
      read().sample(t, before),
  };
}

interface IPreparedHumanFrameReader extends IHumanFrameReader {
  at: (t: number, input?: HumanPostureAt) => IAutoMovieRigidTransform;
  sample: (t: number, input?: HumanPostureAt) => IAutoMovieMotionFrameSample;
}

interface IHumanLiveFrameReader {
  at: (before: HumanPostureAt, t: number) => IAutoMovieRigidTransform;
  sample: (before: HumanPostureAt, t: number) => IAutoMovieMotionFrameSample;
}

/*
 * Whether a frame tree can be bound without resolving a named reader or place.
 */
function isWorldTree(target: IAutoMovieMotionFrameTarget): boolean {
  switch (target.type) {
    case "world":
    case "surface":
      return true;
    case "offset":
      return isWorldTree(target.of);
    case "surfacePatch":
      return (
        "type" in target.of &&
        isWorldTree(target.of) &&
        (target.placement.type === "offset" ||
          isWorldTree(target.placement.toward))
      );
    case "mirror":
      return isWorldTree(target.of) && isWorldTree(target.plane);
    case "turn":
      return (
        isWorldTree(target.of) &&
        isWorldTree(target.from) &&
        isWorldTree(target.to)
      );
    case "between":
      return target.axes !== "root" && isWorldTree(target.a) && isWorldTree(target.b);
    case "aimed":
      return isWorldTree(target.at) && isWorldTree(target.toward) && isWorldTree(target.roll);
    case "held":
    case "link":
    case "place":
    case "ring":
    case "root":
    case "segment":
    case "site":
    case "worn":
      return false;
  }
}

/* A target as one the engine reads, on a posture so far. */
type IEntityStage = (binding: IEntityBinding) => IEntityReader;

interface IEntityBinding {
  before: HumanFrameBefore | undefined;
  scope: AutoMovieEngineMotionFrame.IScope<HumanPostureAt>;
  delay: HumanFrameDelay;
}

type HumanFrameAt = (
  film: number,
  input?: HumanPostureAt,
) => IAutoMovieRigidTransform;

function bindTransform(
  scope: IEntityBinding["scope"],
  read: IEntityReader,
): HumanFrameAt {
  const transform = AutoMovieEngineMotionFrame.prepareTransform(scope, read.shape);
  if (read.fixed !== undefined) return transform(read.fixed);
  return (film, input): IAutoMovieRigidTransform =>
    transform(read.at(film, input))(film, input);
}

/* A world frame whose origin or axes are computed from other reads. */
function derivedWorld(at: HumanFrameAt, fixed: boolean = false): IEntityReader {
  const world = (film: number, input?: HumanPostureAt): IAutoMovieMotionFrameTargetWorld =>
    ({ type: "world", transform: at(film, input) });
  if (fixed) return still(world(0))();
  return { shape: { type: "world", transform: NOWHERE }, at: world };
}

/* A target as one the engine reads at a film second. */
interface IEntityReader {
  /* The target where no second changes it. */
  fixed?: IAutoMovieMotionFrameTarget.IEntity;

  /*
   * The target's shape, which no second changes: what each node is and what
   * its leaves name; its offsets' transforms, planes and turns hold any
   * values, which `at` gives.
   */
  shape: IAutoMovieMotionFrameTarget.IEntity;

  /* The target at a film second. */
  at: (film: number, input?: HumanPostureAt) => IAutoMovieMotionFrameTarget.IEntity;
}

/* A roll guide needs a resolvable component across the aim. */
const AIM_ROLL_SINE: number = Math.sin(
  (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
);

/* A target no second changes. */
function still(fixed: IAutoMovieMotionFrameTarget.IEntity): () => IEntityReader {
  const reader: IEntityReader = {
    fixed,
    shape: fixed,
    at: (): IAutoMovieMotionFrameTarget.IEntity => fixed,
  };
  return (): IEntityReader => reader;
}

/* A frame that holds no value yet: the offset of a shape to be read. */
const NOWHERE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};



/*
 * A frame target as one the engine reads at a film second: a place, a surface,
 * a held prop and a worn prop resolved, an offset's base and a mirror's two
 * frames resolved in turn.
 */
function prepareEntity(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  solves: IHumanFrameSolves,
): IEntityStage {
  switch (target.type) {
    case "world":
    case "root":
    case "site":
    case "link":
    case "segment":
      return still(target);
    case "offset": {
      const of: IEntityStage = prepareEntity(context, target.of, solves.of!);
      return (binding: IEntityBinding): IEntityReader => {
        const base: IEntityReader = of(binding);
        return {
          ...(base.fixed === undefined
            ? {}
            : { fixed: { ...target, of: base.fixed } }),
          shape: { ...target, of: base.shape },
          at: (
            film: number,
            input?: HumanPostureAt,
          ): IAutoMovieMotionFrameTarget.IEntity => ({
            ...target,
            of: base.at(film, input),
          }),
        };
      };
    }
    case "surfacePatch": {
      const of: IEntityStage =
        "kind" in target.of
          ? prepareSurfacePatchAim(context, target.of)
          : prepareEntity(context, target.of, solves.of!);
      const placement = target.placement;
      const toward: IEntityStage | undefined =
        placement.type === "nearest"
          ? prepareEntity(context, placement.toward, solves.toward!)
          : undefined;
      function patch(
        base: IAutoMovieMotionFrameTarget.IEntity,
        point: IAutoMovieMotionFrameTarget.IEntity | undefined,
      ): IAutoMovieMotionFrameTargetSurfacePatch<IAutoMovieMotionFrameTarget.IEntity> {
        return {
          type: "surfacePatch",
          of: base,
          placement:
            placement.type === "offset"
              ? placement
              : { ...placement, toward: point! },
        };
      }
      return (binding: IEntityBinding): IEntityReader => {
        const base: IEntityReader = of(binding);
        const point: IEntityReader | undefined = toward?.(binding);
        return {
          ...(base.fixed === undefined ||
          (point !== undefined && point.fixed === undefined)
            ? {}
            : { fixed: patch(base.fixed, point?.fixed) }),
          shape: patch(base.shape, point?.shape),
          at: (film, input) =>
            patch(base.at(film, input), point?.at(film, input)),
        };
      };
    }
    case "mirror": {
      const of: IEntityStage = prepareEntity(context, target.of, solves.of!);
      const plane: IEntityStage = prepareEntity(
        context,
        target.plane,
        solves.plane!,
      );
      return (binding: IEntityBinding): IEntityReader => {
        const base: IEntityReader = of(binding);
        const glass: IEntityReader = plane(binding);
        return {
          ...(base.fixed === undefined || glass.fixed === undefined
            ? {}
            : { fixed: { ...target, of: base.fixed, plane: glass.fixed } }),
          shape: { ...target, of: base.shape, plane: glass.shape },
          at: (
            film: number,
            input?: HumanPostureAt,
          ): IAutoMovieMotionFrameTarget.IEntity => ({
            ...target,
            of: base.at(film, input),
            plane: glass.at(film, input),
          }),
        };
      };
    }
    case "turn": {
      const of: IEntityStage = prepareEntity(context, target.of, solves.of!);
      const from: IEntityStage = prepareEntity(
        context,
        target.from,
        solves.from!,
      );
      const to: IEntityStage = prepareEntity(context, target.to, solves.to!);
      return (binding: IEntityBinding): IEntityReader => {
        const base: IEntityReader = of(binding);
        const tail: IEntityReader = from(binding);
        const head: IEntityReader = to(binding);
        return {
          ...(base.fixed === undefined ||
          tail.fixed === undefined ||
          head.fixed === undefined
            ? {}
            : {
                fixed: {
                  ...target,
                  of: base.fixed,
                  from: tail.fixed,
                  to: head.fixed,
                },
              }),
          shape: {
            ...target,
            of: base.shape,
            from: tail.shape,
            to: head.shape,
          },
          at: (
            film: number,
            input?: HumanPostureAt,
          ): IAutoMovieMotionFrameTarget.IEntity => ({
            ...target,
            of: base.at(film, input),
            from: tail.at(film, input),
            to: head.at(film, input),
          }),
        };
      };
    }
    case "ring": {
      const angle = 2 * Math.PI * AutoMovieMotionHumanRefusal.Bound.within(
        "target.share", target.share, 0, 1,
      );
      const centre = target.of;
      const site: IAutoMovieAffordance | undefined =
        target.radius === undefined && centre.type === "site" && centre.entity !== undefined
          ? context.prop(centre.entity).prop.affordances?.find((site) => site.id === centre.site)
          : undefined;
      const size: number | undefined =
        site?.kind === "circular-aperture" ? site.radius : undefined;
      const radius: number = AutoMovieMotionHumanRefusal.Bound.above(
        "target.radius",
        target.radius ?? size ?? (site?.aperture ?? 0) / 2,
        0,
        "m",
      );
      const x = Math.cos(angle);
      const z = Math.sin(angle);
      return prepareEntity(context, {
        type: "offset",
        of: centre,
        transform: frameHumanSurface(
          { x: radius * x, y: 0, z: radius * z },
          { x, y: 0, z },
          { x: -z, y: 0, z: x },
        ),
      }, solves);
    }
    case "between": {
      const share: number = AutoMovieMotionHumanRefusal.Bound.within(
        "target.share",
        target.share ?? 0.5,
        0,
        1,
      );
      const a: IEntityStage = prepareEntity(context, target.a, solves.a!);
      const b: IEntityStage = prepareEntity(context, target.b, solves.b!);
      const axes: NonNullable<typeof target.axes> = target.axes ?? "a";
      const world: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
      const fixed: boolean =
        axes !== "root" && isWorldTree(target.a) && isWorldTree(target.b);
      return (binding: IEntityBinding): IEntityReader => {
        const first: HumanFrameAt = bindTransform(binding.scope, a(binding));
        const second: HumanFrameAt = bindTransform(binding.scope, b(binding));
        const heading = axes === "root" ? binding.scope.reader(context.subject).root : undefined;
        return derivedWorld((film, input) => {
          const from: IAutoMovieRigidTransform = first(film, input);
          const to: IAutoMovieRigidTransform = second(film, input);
          return {
            position: AutoMovieEngineVector3.addScaled(
              from.position,
              AutoMovieEngineVector3.subtract(to.position, from.position),
              share,
            ),
            rotation: heading !== undefined
              ? humanFrameTurn(humanFrameHeading(heading(film, input).rotation))
              : axes === "a" ? from.rotation : axes === "b" ? to.rotation : world,
          };
        }, fixed);
      };
    }
    case "aimed": {
      const at: IEntityStage = prepareEntity(context, target.at, solves.at!);
      const toward: IEntityStage = prepareEntity(context, target.toward, solves.toward!);
      const roll: IEntityStage = prepareEntity(context, target.roll, solves.roll!);
      const fixed: boolean =
        isWorldTree(target.at) && isWorldTree(target.toward) && isWorldTree(target.roll);
      return (binding: IEntityBinding): IEntityReader => {
        const origin: HumanFrameAt = bindTransform(binding.scope, at(binding));
        const aim: HumanFrameAt = bindTransform(binding.scope, toward(binding));
        const guide: HumanFrameAt = bindTransform(binding.scope, roll(binding));
        return derivedWorld((film, input) => {
          const point: IAutoMovieVector3 = origin(film, input).position;
          const direction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            aim(film, input).position,
            point,
          );
          if (AutoMovieEngineVector3.length(direction) === 0)
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: "target.toward",
              value: target.toward,
              reason: "the aim origin and destination coincide",
              fix: "give the aim a destination apart from its origin",
            });
          const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(direction);
          const rotation: IAutoMovieQuaternion = guide(film, input).rotation;
          const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
            rotation,
            { x: 0, y: 0, z: 1 },
          );
          const projected: IAutoMovieVector3 = squareHumanFrameVector(forward, y);
          if (AutoMovieEngineVector3.length(projected) < AIM_ROLL_SINE)
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: "target.roll",
              value: target.roll,
              reason: "the roll guide's +Z is parallel to the aim within the film angle refinement",
              fix: "give a roll guide whose +Z crosses the aim",
            });
          return frameHumanSurface(
            point,
            y,
            AutoMovieEngineVector3.normalize(projected),
          );
        }, fixed);
      };
    }
    case "place":
      return preparePlace(context, target, solves);
    case "surface":
      // The ground plane under the point, its +Y up. A deck or terrain a
      // support declares joins with the support reader.
      return still({
        type: "world",
        transform: {
          position: { x: target.under.x, y: 0, z: target.under.z },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      });
    case "held":
      return (): IEntityReader => still(held(context, target.prop))();
    case "worn":
      return (binding: IEntityBinding): IEntityReader => prepareWorn(context, target)(binding);
  }
}

/* A point or shadow target, with the normal its authored aim reads. */
function prepareSurfacePatchAim(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionTargetPoint | IAutoMovieMotionTargetShadow,
): IEntityStage {
  const resolve = prepareFirstHumanBinding(() =>
    prepareResolveHumanTarget(context, target, HUMAN_TARGET_DEFAULTS.ahead),
  );
  const offset: number = context.offset;
  return (binding: IEntityBinding): IEntityReader => {
    const read = prepareHumanFramePosture(context, binding.before);
    return {
      shape: { type: "world", transform: NOWHERE },
      at: (film, input) => {
        const aim: IAutoMovieMotionHumanTarget.IPlace = resolve()(
          film,
          read(film - offset, input),
        );
        const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          aim.normal,
        );
        const rise: IAutoMovieVector3 = squareHumanFrameVector(
          { x: 0, y: 1, z: 0 },
          normal,
        );
        const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.length(rise) > 1e-6
            ? rise
            : squareHumanFrameVector({ x: 0, y: 0, z: 1 }, normal),
        );
        return {
          type: "world",
          transform: frameHumanSurface(aim.point, normal, tangent),
        };
      },
    };
  };
}

/*
 * A point of a worn prop, as offsets on the wearing bone: the prop's wear
 * offset in the bone's posed frame, then the site's frame in the prop's frame
 * at the read second. Refused for a prop nobody wears then, or one held or
 * mounted instead, and for a site the prop does not have.
 */
function prepareWorn(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetWorn,
): IEntityStage {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(target.prop);
  const wear: IAutoMovieMotionHumanProp.IWorn | undefined = reader.prop.worn;
  const refuse = (film: number): AutoMovieMotionHumanRefusal =>
    new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "target.prop",
      value: target.prop,
      reason: `nobody wears ${target.prop} at ${film} s`,
      fix: "put the prop on in an earlier action, or name it held or by its root",
    });
  if (wear === undefined) {
    const read: IEntityReader = {
      shape: { type: "world", transform: NOWHERE },
      at: (film: number): never => {
        throw refuse(film);
      },
    };
    return (): IEntityReader => read;
  }
  const bone: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTarget.IEntity> =
    {
      type: "offset",
      of: {
        type: "link",
        ...(wear.subject === context.subject ? {} : { entity: wear.subject }),
        link: wear.bone,
      },
      transform: wear.offset,
    };
  const site: string | undefined = target.site;
  const prepareSite =
    site === undefined
      ? undefined
      : prepareFirstHumanBinding(() => reader.prepareSite?.(site));
  const read: IEntityReader = {
    shape:
      site === undefined
        ? bone
        : { type: "offset", of: bone, transform: NOWHERE },
    at: (film: number): IAutoMovieMotionFrameTarget.IEntity => {
      if (
        reader.holderAt?.(film) !== undefined ||
        reader.mountAt?.(film) !== undefined
      )
        throw refuse(film);
      if (site === undefined) return bone;
      const point: IAutoMovieRigidTransform | undefined =
        prepareSite?.()?.(film);
      if (point === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "target.site",
          value: site,
          reason: `${target.prop} has no site ${site}`,
          fix: "name a site the prop declares, or its origin",
        });
      return {
        type: "offset",
        of: bone,
        transform: AutoMovieEngineRigidTransform.prepareRelative(
          reader.frame(film),
        )(point),
      };
    },
  };
  return (): IEntityReader => read;
}

/*
 * A default place, taken in the performer's floor frame at its entry: the
 * place's point and normal (`humanTargetFallback`), +X the
 * performer's left made orthogonal to the normal. A side moves a place that
 * states no lateral offset before that shoulder.
 */
function preparePlace(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetPlace,
  solves: IHumanFrameSolves,
): IEntityStage {
  if (target.name === "lap")
    return (binding: IEntityBinding): IEntityReader =>
      derivedWorld(prepareHumanLapFrame(context, target.entity, binding));
  if (target.name === "presented") {
    const refusal: AutoMovieMotionHumanRefusal | undefined = refuseSide(target);
    if (refusal !== undefined)
      return (): IEntityReader => {
        throw refusal;
      };
    return still({
      type: "offset",
      of: { type: "root" },
      transform: prepareHumanPresentedFrame(context, target.side!),
    });
  }
  if (target.name === "boxCarry") {
    if (target.side !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "target.side",
        value: target.side,
        reason: "a boxCarry place is centred on both carry sockets",
        fix: "omit the side",
      });
    if (target.limb === "leg") throw refusePlaceLeg(target);
    return preparePosedPlace(context, prepareBoxCarry(context));
  }
  if (target.name === "shoulder" || target.name === "hipSeat") {
    const refusal: AutoMovieMotionHumanRefusal | undefined = refuseSide(target);
    if (refusal !== undefined)
      return (): IEntityReader => {
        throw refusal;
      };
    const side: AutoMovieHumanSide = target.side!;
    return preparePosedPlace(
      context,
      target.name === "shoulder"
        ? prepareShoulder(context, side)
        : prepareHipSeat(context, side),
    );
  }
  if (
    target.name === "carry" ||
    target.name === "hang" ||
    target.name === "clasp" ||
    target.name === "behindHead" ||
    target.name === "chinOnFists" ||
    target.name === "aboveKnee"
  ) {
    // A place on the performer's own body rides it: read on the posture so
    // far at the second, and returned on the root, so the frame's motion is
    // the body's.
    const refusal: AutoMovieMotionHumanRefusal | undefined =
      refuseSide(target);
    if (refusal !== undefined)
      return (): IEntityReader => {
        throw refusal;
      };
    const side: AutoMovieHumanSide = target.side!;
    const frame: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieRigidTransform =
      target.name === "clasp"
        ? prepareClasp(context, side)
        : target.name === "behindHead"
          ? prepareBehindHead(context, side, solves.behindHead!)
          : target.name === "chinOnFists"
            ? prepareChinOnFists(context, side)
            : target.name === "aboveKnee"
              ? prepareAboveKnee(context, side, target.normal ?? "surface")
              : prepareLimbPlace(
                  context,
                  target.name,
                  side,
                  target.limb ?? "arm",
                  solves.carry ?? 0,
                );
    const offset: number = context.offset;
    return (binding: IEntityBinding): IEntityReader => {
      const read = prepareHumanFramePosture(context, binding.before);
      return {
        shape: { type: "offset", of: { type: "root" }, transform: NOWHERE },
        at: (
          film: number,
          input?: HumanPostureAt,
        ): IAutoMovieMotionFrameTarget.IEntity => {
          const posture: IAutoMovieMotionHumanPosture = read(
            film - offset,
            input,
          );
          return {
            type: "offset",
            of: { type: "root" },
            transform: AutoMovieEngineRigidTransform.prepareRelative(
              humanFrameScope.root(posture),
            )(frame(posture)),
          };
        },
      };
    };
  }
  const defaults: IAutoMovieMotionHumanTarget.IDefault =
    HUMAN_TARGET_DEFAULTS[target.name];
  const side: AutoMovieHumanSide | undefined = target.side;
  const shifted: IAutoMovieMotionHumanTarget.IDefault =
    side === undefined || defaults.lateral !== undefined
      ? defaults
      : { ...defaults, lateral: side === "left" ? 1 : -1 };
  const placed: IAutoMovieMotionHumanTarget.IPlace = prepareHumanTargetFallback(
    context.body,
    shifted,
  )(context.entry.posture);
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(placed.normal);
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      context.entry.posture.yaw,
    ),
    { x: 1, y: 0, z: 0 },
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      left,
      AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(left, y)),
    ),
  );
  const z: IAutoMovieVector3 = AutoMovieEngineVector3.cross(x, y);
  const out: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    out,
    0,
  );
  return still({
    type: "world",
    transform: {
      position: placed.point,
      rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
    },
  });
}

/* Read the displayed posture on the action clock before deriving its frame. */
function preparePosedPlace(
  context: IAutoMovieMotionHumanActionContext,
  frame: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform,
): IEntityStage {
  const offset: number = context.offset;
  return (binding: IEntityBinding): IEntityReader => {
    const read = prepareHumanFramePosture(context, binding.before);
    return derivedWorld((film, input) => frame(read(film - offset, input)));
  };
}

/* The shoulder joint follows the upper arm origin while its axes follow the chest. */
function prepareShoulder(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const arm = side === "left" ? "leftUpperArm" : "rightUpperArm";
  const posed = humanFrameScope.preparePosed(context.body, [arm, "chest"]);
  const index = AutoMovieEngineBoneIndex[arm];
  return (posture) => {
    const bones = posed(posture);
    return {
      position: bones[index]!.worldPosition,
      rotation: bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
    };
  };
}

/* The pelvis's upper outer support point follows the hips, with chest axes. */
function prepareHipSeat(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const body: IAutoMovieMotionHumanBody = context.body;
  // Equal upward and outward components select an upper outer support
  // point as the crest proxy (Godot 8bcb7986, godot_shape_3d.cpp, get_support).
  const outward: IAutoMovieVector3 = {
    x: side === "left" ? 1 : -1,
    y: 1,
    z: 0,
  };
  let point: IAutoMovieVector3 | undefined;
  let reach: number = -Infinity;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== "hips") continue;
    const pose: IAutoMovieRigidTransform = {
      position: segment.offset,
      rotation: segment.rotation,
    };
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(pose.rotation),
      outward,
    );
    for (const shape of segment.shapes) {
      const candidate: IAutoMovieVector3 =
        AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(shape)(
          pose,
          direction,
        ).point;
      const support: number = AutoMovieEngineVector3.dot(candidate, outward);
      if (support > reach) {
        point = candidate;
        reach = support;
      }
    }
  }
  if (point === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "target.name",
      value: "hipSeat",
      reason: "the body has no pelvis collider to support the seat",
      fix: "use a body with a pelvis collider or name a supported site",
    });
  const local: IAutoMovieVector3 = point;
  const posed: ReturnType<typeof humanFrameScope.preparePosed> =
    humanFrameScope.preparePosed(body, ["hips", "chest"]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = posed(posture);
    const hips: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.hips]!;
    return {
      position: AutoMovieEngineVector3.add(
        hips.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(hips.worldRotation, local),
      ),
      rotation: bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
    };
  };
}

/* Both carry grips and the chest use one posed bone demand. */
function prepareBoxCarry(
  context: IAutoMovieMotionHumanActionContext,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const body: IAutoMovieMotionHumanBody = context.body;
  const elbow: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "carry.elbow",
  }).value;
  const carried: IAutoMovieMotionHumanPosture["joints"] = {
    ...limbPlaceJoints(
      "left", "arm", solveHumanCarryAbduction(body, "left", elbow), elbow,
    ),
    ...limbPlaceJoints(
      "right", "arm", solveHumanCarryAbduction(body, "right", elbow), elbow,
    ),
  };
  const { gripLeft, gripRight } = body.surfaces.sockets;
  const posed: ReturnType<typeof humanFrameScope.preparePosed> =
    humanFrameScope.preparePosed(body, [gripLeft.bone, gripRight.bone, "chest"]);
  const left: number = AutoMovieEngineBoneIndex[gripLeft.bone];
  const right: number = AutoMovieEngineBoneIndex[gripRight.bone];
  const omit: ReturnType<typeof prepareOmitHumanLimbs> =
    prepareOmitHumanLimbs(["leftArm", "rightArm"]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = posed({
      ...posture,
      joints: { ...posture.joints, ...carried },
      limbs: omit(posture.limbs),
    });
    const l: IAutoMovieResolvedBone = bones[left]!;
    const r: IAutoMovieResolvedBone = bones[right]!;
    // Godot 8bcb7986, transform_3d.cpp, interpolates the origin independently.
    return {
      position: AutoMovieEngineVector3.prepareLerp(
        AutoMovieEngineVector3.add(
          l.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(l.worldRotation, gripLeft.point),
        ),
        AutoMovieEngineVector3.add(
          r.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(r.worldRotation, gripRight.point),
        ),
      )(0.5),
      rotation: bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
    };
  };
}

/* A sided body place needs a side. Only a hang accepts a leg. */
function refuseSide(
  target: IAutoMovieMotionFrameTargetPlace,
): AutoMovieMotionHumanRefusal | undefined {
  if (target.side === undefined)
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target.side",
      value: target.name,
      reason: `a ${target.name} place is taken by one limb`,
      fix: "name the side of the hand or foot it is taken for",
    });
  if (target.limb === "leg" && target.name !== "hang")
    return refusePlaceLeg(target);
  return undefined;
}

/* A leg can use only the hanging place. */
function refusePlaceLeg(
  target: IAutoMovieMotionFrameTargetPlace,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "target.limb",
    value: "leg",
    reason: `only a hang place accepts a leg, but the place is ${target.name}`,
    fix: "omit the limb, or use a hang for the leg",
  });
}

/*
 * A limb's own place: the posture so far with that limb hanging from its
 * shoulder or hip (the elbow flexed `carry.elbow` for a carry, the arm
 * straight for a hang, the knee flexed `hang.knee` for a hanging leg), read
 * at the hand's grip socket or the foot's sole socket.
 */
function prepareLimbPlace(
  context: IAutoMovieMotionHumanActionContext,
  name: "carry" | "hang",
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  carried: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const flexion: number =
    limb === "leg"
      ? (AutoMovieMotionHumanDefaults.value(context, { key: "hang.knee" })
          .value as number)
      : name === "carry"
        ? (AutoMovieMotionHumanDefaults.value(context, { key: "carry.elbow" })
            .value as number)
        : 0;
  // A straight hanging arm is abducted just enough that its hand clears the
  // thigh: the wrist's line, half the closed hand's depth (taken as half the
  // hand's breadth, the thumb curled over the fingers toward the thigh) in
  // from the hand's inner side, lies beside the thigh's outer surface (the
  // hip joint's half width plus the thigh's radius), reached from the
  // shoulder's half width over the arm's length; shoulders wider than that
  // hang it plumb. A carrying arm is abducted by the least that keeps its
  // forearm clear of the trunk (`solveHumanCarryAbduction`, solved by the
  // command and passed as `carried`): hung plumb, its bent
  // forearm runs through the waist.
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const out: number =
    name === "hang" && limb === "arm"
      ? m.hipHalfWidth + m.thighRadius + m.handBreadth / 2 - m.shoulderHalfWidth
      : 0;
  const abduction: number =
    name === "hang"
      ? (Math.asin(Math.min(1, Math.max(0, out) / (m.upperArm + m.forearm))) *
          180) /
        Math.PI
      : limb === "arm"
        ? carried
        : 0;
  const left: boolean = side === "left";
  const hung: IAutoMovieMotionHumanPosture["joints"] =
    limbPlaceJoints(side, limb, abduction, flexion);
  const omitted: AutoMovieHumanLimb[] = [
    limb === "arm"
      ? left
        ? "leftArm"
        : "rightArm"
      : left
        ? "leftLeg"
        : "rightLeg",
  ];
  const site: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = humanFrameScope.prepareSite(
    context.body,
    limb === "arm"
      ? left
        ? "gripLeft"
        : "gripRight"
      : left
        ? "soleLeft"
        : "soleRight",
  );
  const omit: ReturnType<typeof prepareOmitHumanLimbs> =
    prepareOmitHumanLimbs(omitted);
  // The limb hangs by its joints alone: its goal, if the posture holds one,
  // is dropped.
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform =>
    site({
      ...posture,
      joints: { ...posture.joints, ...hung },
      limbs: omit(posture.limbs),
    });
}

/* Joint settings for a neutral carrying or hanging limb. */
function limbPlaceJoints(
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  abduction: number,
  flexion: number,
): IAutoMovieMotionHumanPosture["joints"] {
  const left: boolean = side === "left";
  const upper: readonly [number, number, number] =
    limb === "arm" ? [0, abduction, 0] : [0, 0, 0];
  const lower: readonly [number, number, number] = [flexion, 0, 0];
  const end: readonly [number, number, number] = [0, 0, 0];
  return limb === "arm"
    ? left
      ? { leftUpperArm: upper, leftLowerArm: lower, leftHand: end }
      : { rightUpperArm: upper, rightLowerArm: lower, rightHand: end }
    : left
      ? { leftUpperLeg: upper, leftLowerLeg: lower, leftFoot: end }
      : { rightUpperLeg: upper, rightLowerLeg: lower, rightFoot: end };
}

/*
 * A flat clasp before the body on the posture so far, the right hand over the
 * left: the left hand's dorsum, halfway down from the sternum to the waist and
 * the forearm and half a hand ahead of the sternum less half the chest's depth
 * (forearms level ahead of upper arms hanging at the trunk's sides), its +Y
 * up and +Z ahead, for the right palm; for the left hand, its own palm's place
 * one wrist thickness (two forearm radii) below, its +Y down.
 */
function prepareClasp(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const m: IAutoMovieBodyMeasure = context.body.measure;
  const breast: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = humanFrameScope.prepareSite(
    context.body,
    "sternum",
  );
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  // The right hand lies over the left: its place is the left's dorsum, and
  // the left's is its own palm beneath.
  const upper: boolean = side === "right";
  const y: IAutoMovieVector3 = upper ? up : { x: 0, y: -1, z: 0 };
  const reach: number = m.forearm + m.hand / 2 - m.chestDepth / 2;
  const lowered: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    up,
    -(m.chestHeight - m.waistHeight) / 2,
  );
  const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    up,
    2 * m.forearmRadius,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const sternum: IAutoMovieRigidTransform = breast(posture);
    const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      sternum.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: outward.x,
      y: 0,
      z: outward.z,
    });
    const dorsum: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        sternum.position,
        AutoMovieEngineVector3.scale(ahead, reach),
      ),
      lowered,
    );
    const position: IAutoMovieVector3 = upper
      ? dorsum
      : AutoMovieEngineVector3.subtract(dorsum, wrist);
    return frameHumanSurface(position, y, ahead);
  };
}

/*
 * Where a palm lies on the back of the head beside the midline, on the
 * posture so far: the head's own colliders met by a ray toward the head's
 * centre (the `headBack` region's point moved the body's head radius in along
 * its normal), from behind it turned toward that side about the head's
 * vertical by `turn` (`solveHumanBehindHeadTurn`, solved by the command); +Y the colliders' outward
 * normal there, +Z the direction the fingers lie, toward the midline round the
 * head and up by the nape share `prepareFingersHumanBehindHead` takes, square to +Y. The turn is the least that leaves a
 * flat hand laid there short of the midline, so two hands laid there have
 * their fingertips meet at the midline and never reach into each other, and
 * each palm touches the head. The pre-migration rest law spaced the palms the
 * same way, by the hand's reach toward the midline (`restGoals.ts` at
 * 17f76734a^, case `behindHead`), but along a straight ray that passes beside
 * a head narrower than that reach.
 */
function prepareBehindHead(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  turn: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const body: IAutoMovieMotionHumanBody = context.body;
  const region: IAutoMovieHumanoidSurfaces.IFrame = humanFrameScope.surface(
    body,
    "headBack",
  );
  const back: (bone: IAutoMovieResolvedBone) => IAutoMovieRigidTransform =
    humanFrameScope.prepareSurfaced(region);
  const posed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResolvedBones = humanFrameScope.preparePosed(
    body,
    region.bone === "head" ? ["head"] : [region.bone, "head"],
  );
  const regionIndex: number = AutoMovieEngineBoneIndex[region.bone];
  const headIndex: number = AutoMovieEngineBoneIndex.head;
  const only: (bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBones =
    humanFrameScope.prepareOnly([headIndex]);
  const cast: (
    back: IAutoMovieVector3,
    outward: IAutoMovieVector3,
    across: IAutoMovieVector3,
  ) => (cosine: number, sine: number) => IHumanBehindHeadRay =
    prepareRayHumanBehindHead(body.measure.headRadius, side);
  const colliders: ReturnType<typeof prepareHumanCollidersCast> =
    prepareHumanCollidersCast(body);
  const cosine: number = Math.cos(turn);
  const sine: number = Math.sin(turn);
  const fingers: (
    head: IAutoMovieResolvedBone["worldRotation"],
  ) => (normal: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareFingersHumanBehindHead(side);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const bones: IAutoMovieResolvedBones = posed(posture);
    const nape: IAutoMovieRigidTransform = back(bones[regionIndex]!);
    const head: IAutoMovieResolvedBone = bones[headIndex]!;
    const ray: IHumanBehindHeadRay = cast(
      nape.position,
      AutoMovieEngineQuaternion.rotateVector(nape.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      AutoMovieEngineQuaternion.rotateVector(head.worldRotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
    )(cosine, sine);
    const found: IAutoMovieMotionHumanColliders.IHit | undefined = colliders(
      only(bones),
    )(ray.from, ray.direction, 2 * HUMAN_BEHIND_HEAD_OUTSIDE);
    if (found === undefined)
      throw new Error(
        "The body's head has no colliders behind it to lay a palm on",
      );
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(found.normal);
    return frameHumanSurface(found.point, y, fingers(head.worldRotation)(y));
  };
}

/*
 * Fists stacked one hand breadth apart under the chin, on the posture so far:
 * for the upper (right) fist the `chin` region, +Y its outward normal; for the
 * lower (left) fist the point one hand breadth straight below it, +Y down.
 * +Z is the body's heading made square to +Y.
 */
function prepareChinOnFists(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const site: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = humanFrameScope.prepareSite(
    context.body,
    "chin",
  );
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const upper: boolean = side === "right";
  const breadth: number = context.body.measure.handBreadth;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const chin: IAutoMovieRigidTransform = site(posture);
    const heading: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanFrameScope.root(posture).rotation,
      { x: 0, y: 0, z: 1 },
    );
    const y: IAutoMovieVector3 = upper
      ? AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(chin.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }),
        )
      : down;
    const position: IAutoMovieVector3 = upper
      ? chin.position
      : AutoMovieEngineVector3.addScaled(chin.position, down, breadth);
    return frameHumanSurface(
      position,
      y,
      AutoMovieEngineVector3.normalize(squareHumanFrameVector(heading, y)),
    );
  };
}

/*
 * Where a palm braces on its own thigh, on the posture so far: the thigh
 * link's front face half the body's hand length above the knee (a `segment`
 * target, the link running from the hip to the knee), +Y the skin's outward
 * normal and +Z the thigh's direction toward the knee made square to it; with
 * `up`, +Y turned to world up at the same origin and +Z made square to that.
 */
function prepareAboveKnee(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  normal: "surface" | "up",
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const m: IAutoMovieBodyMeasure = context.body.measure;
  const thigh: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperLeg" : "rightUpperLeg";
  const link: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = humanFrameScope.prepareLink(
    context.body,
    thigh,
  );
  const point: IAutoMovieRigidTransform = preparePointHumanLink(
    context.body,
    thigh,
  )(1 - m.hand / (2 * m.thigh), "front");
  function skin(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform {
    return AutoMovieEngineRigidTransform.prepareCompose(link(posture))(point);
  }
  if (normal === "surface") return skin;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const surface: IAutoMovieRigidTransform = skin(posture);
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      surface.rotation,
      { x: 0, y: 0, z: 1 },
    );
    return frameHumanSurface(
      surface.position,
      up,
      AutoMovieEngineVector3.normalize(squareHumanFrameVector(along, up)),
    );
  };
}

/*
 * A prop the performer holds at its entry, as an offset on the holding hand:
 * the prop's frame in the hand's frame at the entry (its custody offset), so
 * the frame follows the hand the action moves. Refused for a prop no hand
 * holds.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetLink> {
  const side: AutoMovieHumanSide | undefined =
    context.entry.holds.left === prop
      ? "left"
      : context.entry.holds.right === prop
        ? "right"
        : undefined;
  if (side === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "target.prop",
      value: prop,
      reason: `no hand holds ${prop} as the action begins`,
      fix: "take hold of the prop in an earlier action, or name its root",
    });
  const link: IAutoMovieMotionFrameTargetLink & {
    link: AutoMovieHumanoidBone;
  } = {
    type: "link",
    link: side === "left" ? "leftHand" : "rightHand",
  };
  // Bind the actual displayed entry, before a new part fits the working arm.
  const bone: IAutoMovieResolvedBone =
    preparePoseBones(context.body, [link.link])(context.entry.pose)[AutoMovieEngineBoneIndex[link.link]]!;
  const hand: IAutoMovieRigidTransform = {
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  };
  const item: IAutoMovieRigidTransform = context
    .prop(prop)
    .frame(context.entry.time);
  return {
    type: "offset",
    of: link,
    transform: AutoMovieEngineRigidTransform.prepareRelative(hand)(item),
  };
}
