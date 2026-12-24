import {
  AutoMovieGeometryGarment as Garment,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerScope,
  IAutoMovieMotionGarmentFit,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieResult,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Motion } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { withoutValue } from "../query-answer/withoutValue";
import { prepareWearerSkin } from "./prepareWearerSkin";
import { readGarmentCuts } from "./readGarmentCuts";
import { readGarmentLayer } from "./readGarmentLayer";
import { standGarmentWearer } from "./standGarmentWearer";

/**
 * Read the body that moves under a garment of `prepareGarmentDomain`: its solids and its
 * drawn skin, their way from the stance that the garment was fitted in to step zero, and
 * their places at every boundary.
 */
export function prepareWornGarment(props: {
  model: Pick<IAutoMovieCompilerModel, "product">;
  reader: Reader;
  wearer: string;
  fit: IAutoMovieMotionGarmentFit;
  domain: IAutoMovieMotionIndexedCloth;
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[];
  path: (string | number)[];
  scope?: IAutoMovieCompilerScope["scope"];
}): IAutoMovieResult<Motion.IWorn, IAutoMovieCompilerFinding, null> {
  const { model, reader, wearer, fit, domain, boundaries, path, scope } = props;
  const fitted = readGarmentLayer(model, fit, path, scope);
  if (!fitted.success) return fitted;
  const { layer: { cut, support, stance }, topology, nearest } = fitted.value;
  const stood = standGarmentWearer(reader, wearer, fitted.value, path);
  if (!stood.success) return stood;
  const rig = rigsOf(reader)!.get(wearer)!;
  const body = rig.geometry ?? rig.segments ?? rig.profile;
  if (!body) return motionFailure("motion.soft", "reference", wearer, "a wearer with solid body parts",
    "Nothing bears the cloth.", [...path, "wearer"]);

  const bones: Bone[] = [...stood.value.keys()];
  const shapes: Map<string, Motion.ISolid["shapes"]> = new Map(
    body.segments.map((row) => [row.bone, row.shapes]),
  );
  /** The next bone toward the root that has a solid. */
  const bearer = (bone: Bone): Bone | null => {
    let next: Bone | null | undefined = rig.parents.get(bone);
    while (next && !shapes.has(next)) next = rig.parents.get(next);
    return next ?? null;
  };
  const solids: Motion.ISolid[] = bones.map((id) => ({
    id,
    parent: bearer(id),
    shapes: shapes.get(id) ?? [],
  }));

  const frames: Frame[][] = [];
  let entered: Map<Bone, Frame> = new Map();
  let root: Frame | null = null;
  const times: number[] = boundaries.map(({ step }) =>
    Math.min(reader.interval.end, step * domain.solver.fixedStepDuration),
  );
  for (const filmSecond of times) {
    const read = reader.read({ filmSecond });
    if (!read.success) return read;
    const actor = read.value.performers.find(({ id }) => id === wearer);
    const row: Map<Bone, Frame> = new Map(
      bones.flatMap((bone) => {
        const one = actor?.bones?.[Index[bone]];
        return one ? [[bone, Rigid.bone(one)] as [Bone, Frame]] : [];
      }),
    );
    if (!actor || row.size !== bones.length)
      return motionFailure("motion.soft", "reference", wearer, "every bone of the wearer in every pose",
        "The wearer has no posed skeleton at this step.", [...path, "wearer"]);
    if (!root) {
      root = actor.root;
      entered = row;
    }
    const place = Rigid.prepareCompose(actor.root);
    frames.push(bones.map((bone) => place(row.get(bone)!)));
  }
  if (!root) return motionFailure("motion.soft", "range", boundaries.length, "at least one boundary",
    "The garment has no step.", path);
  const cuts = fit.cuts?.length
    ? readGarmentCuts(reader, fit.cuts, times, [...path, "cuts"])
    : null;
  if (cuts && !cuts.success) return cuts;
  const control = fit.control && Garment.coarsen(cut, fit.control.spacing);
  if (control && !control.success) return motionFailure("motion.soft", "range", fit.control!.spacing,
    "a spacing above the garment's own that keeps its openings", control.errors[0]!.reason, [...path, "control", "spacing"]);
  // Every layer of the dressing goes through the same poses.
  const approach: Frame[][] = lead(bones, rig.parents, stood.value, entered, nearest)
    .map((pose) => pose.map(Rigid.prepareCompose(root!)));
  // Only a dressing on a surface of its own has no skin that could follow the bones.
  let skin: Motion.ISkin | undefined;
  if (fitted.value.frames || stance.length) {
    const { dressing } = fit;
    const drawn = model.product(
      {
        target: "dressing",
        id: dressing.id,
        scope: dressing.type === "reference" ? (dressing.scope ?? scope) : scope,
      },
      { type: "wearerSkin" },
    );
    if (!drawn.success) return withoutValue(drawn);
    const { indices, deviation } = drawn.value;
    const place = prepareWearerSkin(
      drawn.value,
      bones,
      rig.parents,
      [...approach, ...frames],
      STRAIGHT,
    );
    // What it misses also comes out of the room that the fit left.
    skin = { indices, deviation: deviation + STRAIGHT, approach: approach.map((
      _,
      step,
    ) => place(step)),
      frames: frames.map((_, step) => place(approach.length + step)) };
  }
  return {
    success: true,
    value: {
      wearer,
      topology,
      pattern: cut.pattern,
      ...support,
      solids,
      frames,
      approach,
      ...(skin && { skin }),
      ...(fit.aerodynamics && { aerodynamics: fit.aerodynamics }),
      ...(cuts && { cuts: cuts.value }),
      ...(control && { control: control.value }),
    },
  };
}

/** Metres by which the moving skin may miss its correctives, half of what its coarser drawing may leave it. */
const STRAIGHT: number = 2.5e-4;

/**
 * Turn each joint evenly from one pose to another.
 *
 * The cloth sees straight ways between the samples. A turn by `a` leaves the arc of a
 * point at radius `r` by `r a² / 8`, and the samples keep that below the clearance.
 */
function lead(
  bones: readonly Bone[],
  parents: ReadonlyMap<Bone, Bone | null>,
  from: ReadonlyMap<Bone, Frame>,
  to: ReadonlyMap<Bone, Frame>,
  clearance: number,
): Frame[][] {
  const known: ReadonlySet<Bone> = new Set(bones);
  const parentOf = (bone: Bone): Bone | null => {
    const parent: Bone | null | undefined = parents.get(bone);
    return parent && known.has(parent) ? parent : null;
  };
  const local = (pose: ReadonlyMap<Bone, Frame>, bone: Bone): Frame => {
    const parent: Bone | null = parentOf(bone);
    return parent
      ? Rigid.prepareRelative(pose.get(parent)!)(pose.get(bone)!)
      : pose.get(bone)!;
  };
  let reach: number = 0;
  let turn: number = 0;
  const ways = new Map(bones.map((bone) => {
    const a: Frame = local(from, bone);
    const b: Frame = local(to, bone);
    turn = Math.max(turn, Q.angle(a.rotation, b.rotation));
    for (const other of bones)
      reach = Math.max(reach, V.distance(from.get(bone)!.position, from.get(other)!.position));
    const move = V.prepareLerp(a.position, b.position);
    const rotate = Q.prepareSlerp(a.rotation, b.rotation);
    return [bone, (ratio: number): Frame => ({ position: move(ratio), rotation: rotate(ratio) })] as const;
  }));
  const count: number = Math.ceil(turn / Math.sqrt(8 * clearance / reach));
  const samples: Frame[][] = [bones.map((bone) => from.get(bone)!)];
  for (let i: number = 1; i <= count; ++i) {
    const pose: Map<Bone, Frame> = new Map();
    const stand = (bone: Bone): Frame => {
      const done: Frame | undefined = pose.get(bone);
      if (done) return done;
      const parent: Bone | null = parentOf(bone);
      const way: Frame = ways.get(bone)!(i / count);
      const frame: Frame = parent
        ? Rigid.prepareCompose(stand(parent))(way)
        : way;
      pose.set(bone, frame);
      return frame;
    };
    samples.push(bones.map(stand));
  }
  // Equal joints can still stand at another place.
  samples.push(bones.map((bone) => to.get(bone)!));
  return samples;
}
