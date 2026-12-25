import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelRig,
  IAutoMovieRigRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import type { ILeggedContact } from "../entity-rigs/ILeggedContact";
import { stateLeggedRig } from "../entity-rigs/stateLeggedRig";
import type { IJointedBuild } from "./IJointedBuild";
import { jointedCarrier } from "./jointedCarrier";
import { jointedCopies } from "./jointedCopies";

type Node<Value, D extends string> = IAutoMovieModelDeclaration.INode<Value, D>;
type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** The bands and sectors of an ellipsoid; both put corners on its axes. */
const ROUND = { latitudes: 10, longitudes: 20 } as const;

/**
 * The parts, joints and feet of an animal of rounded bodies and jointed limbs.
 *
 * Bone `k` of the limb `leftLeg1` is the part `leftLeg1Bone<k>` on the ball
 * joint `leftLeg1Joint<k>`, from 1 at the body. A foot takes its limb's id and
 * stands at the lowest point of the last bone. The root carries a part that names a
 * joint the build does not have, and `strayRides` reports it.
 *
 * @param build What the animal is made of.
 * @param size What the shares are of.
 * @param colors The animal's colors by the names that its parts state.
 * @returns What to put into the model.
 */
export function declareJointedBuild<D extends string, Id extends string>(
  build: IJointedBuild,
  size: Bind<D>,
  colors: Readonly<Record<string, string>> = {},
): {
  parts: Node<IAutoMovieModelElement, D>[];
  connections: Node<IAutoMovieModelConnection, D>[];
  fits: Node<IAutoMovieModelFit, D>[];
  joints: Node<IAutoMovieModelJoint<Id>, D>[];
  rig: Node<IAutoMovieModelRig, D>;
} {
  const share = (factor: number) => scaled<D>(factor, size);
  const offset = ([x, y, z]: IJointedBuild.Point, sign: number) => ({
    x: share(sign * x),
    y: share(y),
    z: share(z),
  });
  const colorOf = ({ color }: IJointedBuild.IPart): string => colors[color] ?? color;
  const parts: Node<IAutoMovieModelElement, D>[] = [];
  const connections: Node<IAutoMovieModelConnection, D>[] = [];
  const fits: Node<IAutoMovieModelFit, D>[] = [];
  const bounds: {
    readonly id: string;
    readonly kind: "body" | "limbRoot" | "limbDistal";
    readonly link: string | null;
    readonly rides: string | null;
    readonly side: 1 | -1 | 0;
    readonly min: readonly [number, number, number];
    readonly max: readonly [number, number, number];
  }[] = [];
  const consecutive = new Set<string>();
  const joints: Node<IAutoMovieModelJoint, D>[] = [];
  const contacts: ILeggedContact<D>[] = [];
  const carrier = jointedCarrier(build);
  /** The bodies fixed to what a joint carries. */
  const ridersOf = (joint: string): string[] =>
    build.bodies.flatMap((body) =>
      body.joint === undefined
        ? jointedCopies(body)
            .filter(({ prefix }) => carrier(body, prefix) === joint)
            .map(({ prefix }) => `${prefix}${body.id}`)
        : [],
    );

  for (const body of build.bodies)
    for (const { sign, prefix } of jointedCopies(body)) {
      const id = `${prefix}${body.id}`;
      const { shape, joint } = body;
      const rides = carrier(body, prefix) ?? null;
      const link: string | null = joint === undefined ? rides : `${prefix}${joint.id}`;
      const side: 1 | -1 | 0 = body.paired ? (sign > 0 ? 1 : -1) : 0;
      if (shape.type === "rod") {
        parts.push(
          rodPart<D>(
            id,
            share(shape.radius),
            offset(shape.from, sign),
            offset(shape.to, sign),
            colorOf(body),
            true,
          ),
        );
        bounds.push({
          ...rodBounds(id, shape.from, shape.to, shape.radius, sign),
          kind: "body",
          link,
          rides,
          side,
        });
      } else if (shape.type === "turned") {
        parts.push({
          id,
          color: colorOf(body),
          shape: {
            type: "ring",
            profile: shape.profile.map(([radius, along]) => ({
              x: share(radius),
              y: share(along),
            })),
            segments: ROUND.longitudes,
          },
        });
        // A ring's own `+Y` is its axis.
        connections.push(
          placeAt<D>(id, offset(shape.at, sign), undefined, { x: 90 }),
        );
        const radius: number = Math.max(...shape.profile.map(([r]) => r));
        const alongs: readonly number[] = shape.profile.map(([, along]) => along);
        const [ax, ay, az] = [sign * shape.at[0], shape.at[1], shape.at[2]];
        bounds.push({
          id,
          kind: "body",
          link,
          rides,
          side,
          min: [ax - radius, ay - radius, az + Math.min(...alongs)],
          max: [ax + radius, ay + radius, az + Math.max(...alongs)],
        });
      } else {
        const [x, y, z] = shape.radii;
        parts.push({
          id,
          color: colorOf(body),
          shape: {
            type: "ellipsoid",
            radii: { x: share(x), y: share(y), z: share(z) },
            ...ROUND,
          },
        });
        connections.push(placeAt<D>(id, offset(shape.at, sign)));
        const [ax, ay, az] = [sign * shape.at[0], shape.at[1], shape.at[2]];
        bounds.push({
          id,
          kind: "body",
          link,
          rides,
          side,
          min: [ax - x, ay - y, az - z],
          max: [ax + x, ay + y, az + z],
        });
      }
      if (joint === undefined) continue;
      const name = `${prefix}${joint.id}`;
      const common = {
        id: name,
        carries: [id, ...ridersOf(name)],
        rides,
      };
      joints.push(
        joint.type === "hinge"
          ? {
              ...common,
              kind: "hinge",
              at: {
                part: null,
                offset: offset(joint.at, sign),
                facing: {
                  out: axisOf(joint.axis, sign),
                  along: wayOf(joint.along, sign),
                },
              },
              travel: joint.travel,
              reverse: joint.reverse,
            }
          : {
              ...common,
              ...limitsOf(joint.limits, sign),
              kind: "ball",
              at: {
                part: null,
                offset: offset(joint.at, sign),
                facing: {
                  out: wayOf(joint.bone, sign),
                  along: axisOf(joint.lateral, sign),
                },
              },
              lateral: axisOf(joint.lateral, sign),
            },
      );
    }

  for (const limb of build.limbs)
    for (const { sign, prefix } of jointedCopies(limb)) {
      const id = `${prefix}${limb.id}`;
      const root = limb.points[0]!;
      const tip = limb.points.at(-1)!;
      // A limb straight under its root goes no way, and bends as one that goes ahead.
      const upright = root[0] === tip[0] && root[2] === tip[2];
      const lateral = axisOf(
        upright ? [-1, 0, 0] : [root[2] - tip[2], 0, tip[0] - root[0]],
        sign,
      );
      const bones = limb.points.slice(1).map((to, index) => ({
        part: `${id}${limb.bones?.[index] ?? `Bone${index + 1}`}`,
        joint: `${id}Joint${index + 1}`,
        from: limb.points[index]!,
        to,
        limits: limb.joints[index] ?? {},
      }));
      const limbSide: 1 | -1 | 0 = limb.paired ? (sign > 0 ? 1 : -1) : 0;
      bones.forEach(({ part, joint, from, to, limits }, index) => {
        const boneRides: string | null =
          index > 0 ? bones[index - 1]!.joint : carrier(limb, prefix) ?? null;
        parts.push({
          id: part,
          color: colorOf(limb),
          shape: {
            type: "strut",
            radius: share(limb.radius),
            from: { part: null, offset: offset(from, sign) },
            to: { part: null, offset: offset(to, sign) },
            // A foot's flat end meets the floor by its rim.
            ...(limb.foot && index === bones.length - 1
              ? { rim: "to" as const }
              : { round: true }),
          },
        });
        bounds.push({
          ...rodBounds(part, from, to, limb.radius, sign),
          kind: index === 0 ? "limbRoot" : "limbDistal",
          link: joint,
          rides: boneRides,
          side: limbSide,
        });
        if (index > 0) {
          const previous: string = bones[index - 1]!.part;
          fits.push({ parts: [previous, part], depth: share(2 * limb.radius) });
          consecutive.add(`${previous}|${part}`);
          consecutive.add(`${part}|${previous}`);
        }
        joints.push({
          ...limitsOf(limits, sign),
          id: joint,
          kind: "ball",
          at: { part, align: { y: "min" } },
          lateral,
          carries: [part, ...ridersOf(joint)],
          rides: boneRides,
        });
      });
      if (limb.foot)
        contacts.push({
          id,
          at: {
            part: bones.at(-1)!.part,
            farthest: { x: 0, y: -1, z: 0 },
            axes: "model",
            facing: {
              out: { x: 0, y: -1, z: 0 },
              along: { x: -1, y: 0, z: 0 },
            },
          },
          chain: bones.map(({ joint }) => joint),
        });
    }
  // Declare fits only for structurally joined or fused attachments (limb root
  // seating into its carrying body, body mounted on a bone's joint, or bodies
  // sharing a link / parent-child body joint). Never waive overlaps between
  // separate limbs, opposite sides, distal bones and unrelated bodies, or
  // non-adjacent body segments.
  for (let i = 0; i < bounds.length; i++) {
    const a = bounds[i]!;
    for (let j = i + 1; j < bounds.length; j++) {
      const b = bounds[j]!;
      if (consecutive.has(`${a.id}|${b.id}`)) continue;
      if (!isStructuralAttachment(a, b)) continue;
      const depth: number = Math.min(
        Math.min(a.max[0], b.max[0]) - Math.max(a.min[0], b.min[0]),
        Math.min(a.max[1], b.max[1]) - Math.max(a.min[1], b.min[1]),
        Math.min(a.max[2], b.max[2]) - Math.max(a.min[2], b.min[2]),
      );
      if (depth > 1e-6) fits.push({ parts: [a.id, b.id], depth: share(depth) });
    }
  }
  return {
    parts,
    connections,
    fits,
    // The build names its joints, and the animal's own type says which it has.
    joints: joints as Node<IAutoMovieModelJoint<Id>, D>[],
    // Such an animal also walks up walls, so its feet follow its body and not its weight.
    rig: stateLeggedRig<D>({
      root: build.root, contacts, joints, sites: [], feet: contacts.map(({ id }) => id), hangs: false,
      paired: pairsOf(build),
      turned: build.bodies.flatMap(({ joint, paired }) =>
        joint?.type === "hinge" && paired !== true && joint.axis[0] === 0 ? [joint.id] : []),
    }),
  };
}

/** Each joint and foot of a left copy with that of the right copy. */
function pairsOf(build: IJointedBuild): (readonly [left: string, right: string])[] {
  return [
    ...build.bodies.flatMap(({ paired, joint }) =>
      paired && joint !== undefined ? [joint.id] : []),
    ...build.limbs.flatMap(({ id, paired, points }) =>
      paired ? [id, ...points.slice(1).map((_, index) => `${id}Joint${index + 1}`)] : []),
  ].map((id) => [`left${id}`, `right${id}`]);
}

/**
 * The turns allowed on the side of `sign`. The mirror image flexes about the
 * mirrored axis, and abducts and twists about axes that point the other way.
 */
function limitsOf(
  { flexion, abduction, twist }: IJointedBuild.ILimits,
  sign: number,
): IJointedBuild.ILimits {
  const turned = (range: IAutoMovieRigRange | undefined) =>
    range === undefined || sign > 0
      ? range
      : { least: -range.most, most: -range.least };
  return { flexion, abduction: turned(abduction), twist: turned(twist) };
}

/** A direction on the side of `sign`. */
function wayOf(
  [x, y, z]: IJointedBuild.Point,
  sign: number,
): IAutoMovieVector3 {
  return { x: sign * x, y, z };
}

/** An axis on the side of `sign`, about which the mirror image turns alike. */
function axisOf(
  [x, y, z]: IJointedBuild.Point,
  sign: number,
): IAutoMovieVector3 {
  return { x, y: sign * y, z: sign * z };
}

/** Whether two parts share a declared structural attachment rather than an accidental overlap. */
function isStructuralAttachment(
  a: {
    readonly kind: "body" | "limbRoot" | "limbDistal";
    readonly link: string | null;
    readonly rides: string | null;
    readonly side: 1 | -1 | 0;
  },
  b: {
    readonly kind: "body" | "limbRoot" | "limbDistal";
    readonly link: string | null;
    readonly rides: string | null;
    readonly side: 1 | -1 | 0;
  },
): boolean {
  if (a.side !== 0 && b.side !== 0 && a.side !== b.side) return false;
  if (a.kind === "body" && b.kind === "body")
    return a.link === b.link || a.rides === b.link || b.rides === a.link;
  if (a.kind === "limbRoot" && b.kind === "body") return b.link === a.rides;
  if (b.kind === "limbRoot" && a.kind === "body") return a.link === b.rides;
  if (a.kind === "body" && b.kind !== "body") return a.rides === b.link;
  if (b.kind === "body" && a.kind !== "body") return b.rides === a.link;
  return false;
}

/** Axis-aligned bounds of a rounded rod or limb bone on the side of `sign`. */
function rodBounds(
  id: string,
  from: IJointedBuild.Point,
  to: IJointedBuild.Point,
  radius: number,
  sign: number,
): {
  readonly id: string;
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
} {
  const fx: number = sign * from[0];
  const tx: number = sign * to[0];
  return {
    id,
    min: [
      Math.min(fx, tx) - radius,
      Math.min(from[1], to[1]) - radius,
      Math.min(from[2], to[2]) - radius,
    ],
    max: [
      Math.max(fx, tx) + radius,
      Math.max(from[1], to[1]) + radius,
      Math.max(from[2], to[2]) + radius,
    ],
  };
}
