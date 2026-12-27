import { AutoMovieGeometrySurfaceClearanceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieRigAxis,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieRigLoose,
  IAutoMovieRigMaterial,
  IAutoMovieRigRange,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import type { IOpenRig } from "./IOpenRig";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/**
 * Lay what a declaration states for its rig over what follows from its parts.
 *
 * Each stated member of a coordinate replaces the made one. Its range may become
 * narrower and never wider, because the measured one stands at the joint. A wider one is
 * reported and ends where the measured one does. A coordinate that is not there is reported
 * and changes nothing.
 *
 * Each stated member of a material replaces the made one too, and what it leaves out stays.
 * A material gives way in one of two ways, evenly or as a test measured it, so a stated way
 * takes the place of the other one. A site or a loose part replaces the made one of its id whole, and a joint that a stated
 * loose part names leaves the made one. A site without a surface gets the face that the
 * solids of its link have in its plane. Everything else is added.
 */
export function layStated(
  made: IOpenRig,
  stated: IAutoMovieModelProducts["statedRig"],
  report: IRigFinding[],
): IOpenRig {
  if (stated === null) return made;
  const { coordinates, sites, ends, materials, couplings, loose, ...others } = stated;
  const swinging: ReadonlySet<string> = new Set(
    (loose ?? []).flatMap((part) => part.type === "joints" ? part.joints : []),
  );
  const joints: Map<string, IAutoMovieRigJoint> = new Map(
    (made.joints ?? []).map((joint) => [joint.id, joint]),
  );
  const measured: ReadonlyMap<string, IAutoMovieRigMaterial> = new Map(
    (made.materials ?? []).map((material) => [material.id, material]),
  );
  for (
    const [index, { coordinate, ...freedom }] of
    (coordinates ?? []).entries()
  ) {
    const segments: readonly (string | number)[] = [
      "rig",
      "coordinates",
      index,
    ];
    const joint: IAutoMovieRigJoint | undefined = joints.get(coordinate.of);
    const names: readonly string[] = joint === undefined ? [] : axesOf(joint);
    const axis: string | undefined = coordinate.axis ??
      (names.length === 1 ? names[0] : undefined);
    if (joint === undefined || axis === undefined || !names.includes(axis)) {
      report.push(rigFinding({
        kind: "reference",
        segments: [...segments, "coordinate"],
        value: coordinate.axis === undefined ? coordinate.of : `${coordinate.of}.${coordinate.axis}`,
        expected: joint === undefined ? "A joint of the model" : `One of the axes ${names.join(", ")}`,
        reason: joint === undefined
          ? `The model has no joint "${coordinate.of}" here.`
          : `"${coordinate.of}" has no such coordinate that can move.`,
        fix: "Name a coordinate that the model has, or leave the statement out under the same condition as its joint.",
        feasible: { kind: "alternatives", values: joint === undefined ? [...joints.keys()] : names },
      }));
      continue;
    }
    const wide: IAutoMovieRigRange | null = freedomOf(joint, axis).range;
    if (
      freedom.range === undefined || wide === null ||
      (freedom.range !== null &&
        freedom.range.least >= wide.least &&
        freedom.range.most <= wide.most)
    )
      joints.set(joint.id, withFreedom(joint, axis, freedom));
    else {
      const within = (value: number): number => Math.min(
        Math.max(value, wide.least),
        wide.most,
      );
      joints.set(
        joint.id,
        withFreedom(joint, axis, {
          ...freedom,
          range: freedom.range === null
            ? wide
            : {
                least: within(freedom.range.least),
                most: within(freedom.range.most),
              },
        }),
      );
      report.push(rigFinding({
        kind: "range",
        segments: [...segments, "range"],
        value: freedom.range === null ? null : [freedom.range.least, freedom.range.most],
        expected: `A range within ${wide.least} to ${wide.most}`,
        reason: `The joint "${coordinate.of}" states its measured range itself, and this one is wider. It ends where the measured one does.`,
        fix: "Narrow this range, or correct the measured one at the joint.",
      }));
    }
  }
  return {
    ...made,
    ...others,
    joints: [...joints.values()],
    couplings: [...(made.couplings ?? []), ...(couplings ?? [])],
    sites: replace(made.sites ?? [], (sites ?? []).map(faced)),
    ends: [...made.ends, ...(ends ?? [])],
    materials: replace(
      made.materials ?? [],
      (materials ?? []).map((material) => withMaterial(measured.get(material.id), material)),
    ),
    ...(made.loose === undefined && loose === undefined
      ? {}
      : { loose: replace((made.loose ?? []).flatMap(rest), loose ?? []) }),
  };

  /** A stated site with its surface, and with the material of the solids that give it one. */
  function faced(
    { surface, ...site }: IAutoMovieModelProducts.IStatedSite,
  ): IAutoMovieRigSite {
    if (surface !== undefined) return { ...site, surface };
    const { on } = site;
    if (on.type !== "link") return { ...site, surface: { type: "point" } };
    const solids: readonly IAutoMovieRigSolid[] =
      made.links.find((link) => link.id === on.id)?.solids ?? [];
    return {
      ...(solids.length === 0 ? {} : { material: solids[0]!.material }),
      ...site,
      surface: AutoMovieGeometrySurfaceClearanceOperations.contactFacePatch(
        on.frame,
        solids,
      ),
    };
  }

  /** A made group of joints without those that a stated one names. */
  function rest(part: IAutoMovieRigLoose): readonly IAutoMovieRigLoose[] {
    if (part.type !== "joints") return [part];
    const joints: readonly string[] = part.joints.filter(
      (joint) => !swinging.has(joint),
    );
    return joints.length === 0 ? [] : [{ ...part, joints }];
  }
}

function axesOf(joint: IAutoMovieRigJoint): readonly string[] {
  return joint.motion.type === "ball"
    ? ["x", "y", "twist"]
    : joint.motion.axes.map((axis) => axis.id);
}

function freedomOf(
  joint: IAutoMovieRigJoint,
  axis: string,
): IAutoMovieRigFreedom {
  return joint.motion.type === "ball"
    ? joint.motion[axis as keyof Pick<IAutoMovieRigJointBall, "x" | "y" | "twist">]
    : joint.motion.axes.find((one) => one.id === axis)!;
}

function withFreedom(
  joint: IAutoMovieRigJoint,
  axis: string,
  freedom: Partial<IAutoMovieRigFreedom>,
): IAutoMovieRigJoint {
  return {
    ...joint,
    motion: joint.motion.type === "ball"
      ? { ...joint.motion, [axis]: { ...freedomOf(joint, axis), ...freedom } }
      : {
          ...joint.motion,
          axes: joint.motion.axes.map((one): IAutoMovieRigAxis =>
            one.id === axis ? { ...one, ...freedom } : one,
          ),
        },
  };
}

function withMaterial(
  made: IAutoMovieRigMaterial | undefined,
  stated: IAutoMovieRigMaterial,
): IAutoMovieRigMaterial {
  if (made === undefined) return stated;
  const { pressed, compliance, maximumCompression, ...rest } = made;
  if (stated.pressed !== undefined) return { ...rest, ...stated };
  const even: boolean = stated.compliance !== undefined || stated.maximumCompression !== undefined;
  return {
    ...rest,
    ...(pressed === undefined || even ? {} : { pressed }),
    ...(compliance === undefined ? {} : { compliance }),
    ...(maximumCompression === undefined ? {} : { maximumCompression }),
    ...stated,
  };
}

/** Put each new member at the place of the old one of its id, or behind all. */
function replace<Member extends Readonly<Record<"id", string>>>(
  old: readonly Member[],
  fresh: readonly Member[],
): readonly Member[] {
  const members: Map<string, Member> = new Map(
    old.map((member) => [member.id, member]),
  );
  for (const member of fresh) members.set(member.id, member);
  return [...members.values()];
}
