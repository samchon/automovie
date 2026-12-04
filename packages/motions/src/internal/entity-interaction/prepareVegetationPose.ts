import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineWind,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieMotionProp } from "../../entity/AutoMovieMotionProp";

/** Prepare the placed hinges, bind their wind responses and hold their ends. */
export function prepareVegetationPose<Link extends string>(
  scene: IScene<Link>,
  branches: readonly [AutoMovieMotionProp.IVegetationHinge<Link>],
): IResult<Link>;

export function prepareVegetationPose<Link extends string>(
  scene: IScene<Link>,
  branches: AutoMovieMotionProp.IVegetationSiblingPose<Link>["branches"],
): IResult<Link, "duplicate" | "non-sibling">;

export function prepareVegetationPose<Link extends string>(
  scene: IScene<Link>,
  branches: readonly AutoMovieMotionProp.IVegetationHinge<Link>[],
): IResult<Link, "duplicate" | "non-sibling"> {
  const { entity, placement, start, end, wind } = scene;
  if (!(Number.isFinite(start) && Number.isFinite(end) && start < end))
    return {
      success: false,
      type: "clock",
      axis: "end",
      value: end,
      feasible: null,
      fix: "Give ordered finite film seconds for the start and end of the bend.",
    };

  const siblings: boolean = branches.length > 1;
  const bones: ReadonlyMap<Link, IAutoMovieArticulatedRig.IBone<Link>> = new Map(
    entity.rig.bones.map((bone) => [bone.bone, bone]),
  );
  const selected: Set<Link> = new Set();
  const hinges: ISelectedHinge<Link>[] = [];
  let parent: Link | undefined;
  for (const [index, branch] of branches.entries()) {
    const link: Link = branch.link;
    const path: string = siblings ? `branches[${index}].` : "";
    if (selected.has(link))
      return {
        success: false,
        type: "duplicate",
        axis: `${path}link`,
        value: index,
        feasible: null,
        fix: "Author one beam per branch hinge.",
      };
    const bone: IAutoMovieArticulatedRig.IBone<Link> | undefined =
      bones.get(link);
    const joint: IAutoMovieArticulatedRig.IBone<Link>["joint"] | undefined =
      bone?.joint;
    if (
      bone === undefined ||
      bone.parent === null ||
      joint === undefined ||
      (joint.type !== "continuous" &&
        (joint.type !== "revolute" ||
          joint.limit.min > -90 ||
          joint.limit.max < 90)) ||
      joint.coupling !== undefined ||
      joint.interlock !== undefined
    )
      return {
        success: false,
        type: "hinge",
        axis: `${path}link`,
        value: bone === undefined ? 0 : 1,
        feasible: null,
        fix: "Use a non-root hinge with no coupling or interlock. Use a continuous hinge or limits that cover -90 to +90 degrees.",
      };
    if (parent !== undefined && bone.parent !== parent)
      return {
        success: false,
        type: "non-sibling",
        axis: `${path}link`,
        value: index,
        feasible: null,
        fix: "Place the branch hinges under the same fixed parent.",
      };
    parent = bone.parent;
    selected.add(link);
    hinges.push({ link, branch: branch.branch, axis: joint.axis, path });
  }
  if (
    entity.rig.bones.some(
      (bone): boolean => bone.joint.type !== "fixed" && !selected.has(bone.bone),
    )
  )
    return {
      success: false,
      type: "hinge",
      axis: siblings ? "branches" : "link",
      value: 1,
      feasible: null,
      fix: "Fix every joint outside the authored branch hinges.",
    };

  const root: IAutoMovieRigidTransform = {
    position: { ...placement.position },
    rotation: { ...placement.rotation },
  };
  const rig: IAutoMovieArticulatedRigReader<Link> =
    AutoMovieEngineKinematics.prepareArticulatedRig(entity.rig);
  const indices: ReadonlyMap<Link, number> = new Map(
    rig.bones.map((link, index) => [link, index]),
  );
  const rest: readonly (IAutoMovieTransform | undefined)[] = rig
    .demand([...selected])
    .read(undefined, {
      translation: root.position,
      rotation: root.rotation,
      scale: { x: 1, y: 1, z: 1 },
    });
  const world: IWorldHinge<Link>[] = [];
  const mean: IAutoMovieVector3 = wind.mean;
  for (const hinge of hinges) {
    const placed: ReturnType<typeof prepareWorldHinge<Link>> = prepareWorldHinge(
      hinge,
      rest[indices.get(hinge.link)!]!,
      mean,
    );
    if (!placed.success) return placed;
    world.push(placed.value);
  }

  const field: ReturnType<typeof AutoMovieEngineWind.prepare> =
    AutoMovieEngineWind.prepare(wind);
  if (!field.success) return field;
  const travels: ITravel<Link>[] = [];
  for (const { link, branch, sign, path } of world) {
    const bend: ReturnType<typeof AutoMovieEngineWind.sway> =
      AutoMovieEngineWind.sway(branch, field.value);
    if (!bend.success) return { ...bend, axis: `${path}${bend.axis}` };
    const sway: (t: number) => AutoMovieEngineWind.IBend = bend.value;
    travels.push({
      link,
      angle: (t: number): number => sign * sway(t).angle(1),
    });
  }
  function anglesAt(t: number): Partial<Record<Link, number>> {
    return Object.fromEntries(
      travels.map(({ link, angle }): [Link, number] => [link, angle(t)]),
    ) as Partial<Record<Link, number>>;
  }
  const opening: Partial<Record<Link, number>> = anglesAt(start);
  const closing: Partial<Record<Link, number>> = anglesAt(end);
  return {
    success: true,
    value: {
      entity,
      start,
      end,
      cycles: [],
      instants: [],
      pose: (t: number): IAutoMovieMotionPose<Link> => ({
        root: {
          position: { ...root.position },
          rotation: { ...root.rotation },
        },
        links: {},
        travels:
          t <= start ? { ...opening } : t >= end ? { ...closing } : anglesAt(t),
      }),
      rate: (): null => null,
    },
  };
}

type IScene<Link extends string> = Omit<
  AutoMovieMotionProp.IVegetationPose<Link>,
  "link" | "branch"
>;

type IResult<Link extends string, Refusal extends string = never> =
  | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
  | IAutoMovieEngineRefusal<
      AutoMovieEngineWind.RefusalKind | "hinge" | "clock" | Refusal
    >;

interface ISelectedHinge<
  Link extends string,
> extends AutoMovieMotionProp.IVegetationHinge<Link> {
  axis: IAutoMovieVector3;
  path: string;
}

interface IWorldHinge<Link extends string> {
  link: Link;
  branch: AutoMovieEngineWind.IBranch;
  sign: number;
  path: string;
}

interface ITravel<Link extends string> {
  link: Link;
  angle: (t: number) => number;
}

/** Align the joint with the bend and bind its own world rest beam. */
function prepareWorldHinge<Link extends string>(
  hinge: ISelectedHinge<Link>,
  rest: IAutoMovieTransform,
  wind: IAutoMovieVector3,
):
  | IAutoMovieMotionPreparationSuccess<IWorldHinge<Link>>
  | IAutoMovieEngineRefusal<"hinge"> {
  const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const jointAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest.rotation,
    AutoMovieEngineVector3.normalize(hinge.axis),
  );
  const bendAxis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    direction,
    wind,
  );
  const alignment: number = AutoMovieEngineVector3.dot(jointAxis, bendAxis);
  const angularError: number =
    (Math.atan2(
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.cross(jointAxis, bendAxis),
      ),
      Math.abs(alignment),
    ) * 180) / Math.PI;
  if (angularError > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE)
    return {
      success: false,
      type: "hinge",
      axis: `${hinge.path}link.axis`,
      value: angularError,
      feasible: {
        type: "range",
        minimum: 0,
        maximum: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
        unit: "deg",
      },
      fix: "Align the hinge with the bend axis perpendicular to the branch and mean wind.",
    };
  return {
    success: true,
    value: {
      link: hinge.link,
      branch: { ...hinge.branch, base: rest.translation, direction },
      sign: alignment < 0 ? -1 : 1,
      path: hinge.path,
    },
  };
}
