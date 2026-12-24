import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelEntity,
  IAutoMovieModelJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { stateLeggedRig } from "../entity-rigs/stateLeggedRig";
import type { IJointedBuild } from "./IJointedBuild";

type Node<Value, D extends string> = IAutoMovieModelDeclaration.INode<Value, D>;
type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** The bands and sectors of an ellipsoid; both put corners on its axes. */
const ROUND = { latitudes: 10, longitudes: 20 } as const;

/**
 * The parts, joints and feet of an animal of rounded bodies and jointed limbs.
 *
 * Bone `k` of the limb `leftLeg1` is the part `leftLeg1Bone<k>` on the ball
 * joint `leftLeg1Joint<k>`, from 1 at the body. A foot takes its limb's id and
 * stands at the lowest point of the last bone.
 *
 * @param build What the animal is made of.
 * @param size What the shares are of.
 * @returns What to put into the model.
 * @throws RangeError when a part rides a joint the build does not have.
 */
export function declareJointedBuild<D extends string, Id extends string>(
  build: IJointedBuild,
  size: Bind<D>,
): {
  parts: Node<IAutoMovieModelElement, D>[];
  connections: Node<IAutoMovieModelConnection, D>[];
  joints: Node<IAutoMovieModelJoint<Id>, D>[];
  entity: Node<IAutoMovieModelEntity, D>;
} {
  const share = (factor: number) => scaled<D>(factor, size);
  const offset = ([x, y, z]: IJointedBuild.Point, sign: number) => ({
    x: share(sign * x),
    y: share(y),
    z: share(z),
  });
  const parts: Node<IAutoMovieModelElement, D>[] = [];
  const connections: Node<IAutoMovieModelConnection, D>[] = [];
  const joints: Node<IAutoMovieModelJoint, D>[] = [];
  const effectors: Node<IAutoMovieModelEntity.IEffector, D>[] = [];
  const named = new Set<string>([
    ...build.bodies.flatMap(({ joint, ...body }) =>
      joint === undefined
        ? []
        : copiesOf(body).map(({ prefix }) => `${prefix}${joint.id}`),
    ),
    ...build.limbs.flatMap((limb) =>
      copiesOf(limb).flatMap(({ prefix }) =>
        limb.points
          .slice(1)
          .map((_, index) => `${prefix}${limb.id}Joint${index + 1}`),
      ),
    ),
  ]);
  /** The joint that carries a copy: its own side's, or the one of that name. */
  const carrierOf = (
    part: IJointedBuild.IPart,
    prefix: string,
  ): string | null => {
    if (part.rides === undefined) return null;
    const found = [`${prefix}${part.rides}`, part.rides].find((id) =>
      named.has(id),
    );
    if (found === undefined)
      throw new RangeError(
        `${prefix}${part.id} rides ${part.rides}, which is no joint of the build.`,
      );
    return found;
  };
  /** The bodies fixed to what a joint carries. */
  const ridersOf = (joint: string): string[] =>
    build.bodies.flatMap((body) =>
      body.joint === undefined
        ? copiesOf(body)
            .filter(({ prefix }) => carrierOf(body, prefix) === joint)
            .map(({ prefix }) => `${prefix}${body.id}`)
        : [],
    );

  for (const body of build.bodies)
    for (const { sign, prefix } of copiesOf(body)) {
      const id = `${prefix}${body.id}`;
      const { shape, joint } = body;
      const rides = carrierOf(body, prefix);
      if (shape.type === "rod")
        parts.push(
          rodPart<D>(
            id,
            share(shape.radius),
            offset(shape.from, sign),
            offset(shape.to, sign),
            body.color,
            true,
          ),
        );
      else if (shape.type === "turned") {
        parts.push({
          id,
          color: body.color,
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
      } else {
        const [x, y, z] = shape.radii;
        parts.push({
          id,
          color: body.color,
          shape: {
            type: "ellipsoid",
            radii: { x: share(x), y: share(y), z: share(z) },
            ...ROUND,
          },
        });
        connections.push(placeAt<D>(id, offset(shape.at, sign)));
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
    for (const { side, sign, prefix } of copiesOf(limb)) {
      const id = `${prefix}${limb.id}`;
      const root = limb.points[0]!;
      const tip = limb.points.at(-1)!;
      const lateral = axisOf([root[2] - tip[2], 0, tip[0] - root[0]], sign);
      const bones = limb.points.slice(1).map((to, index) => ({
        part: `${id}${limb.bones?.[index] ?? `Bone${index + 1}`}`,
        joint: `${id}Joint${index + 1}`,
        from: limb.points[index]!,
        to,
        limits: limb.joints[index] ?? {},
      }));
      bones.forEach(({ part, joint, from, to, limits }, index) => {
        parts.push({
          id: part,
          color: limb.color,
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
        joints.push({
          ...limitsOf(limits, sign),
          id: joint,
          kind: "ball",
          at: { part, align: { y: "min" } },
          lateral,
          carries: [part, ...ridersOf(joint)],
          rides:
            index > 0 ? bones[index - 1]!.joint : carrierOf(limb, prefix),
        });
      });
      if (limb.foot)
        effectors.push({
          id,
          kind: "foot",
          side,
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
  return {
    parts,
    connections,
    // The build names its joints, and the animal's own type says which it has.
    joints: joints as Node<IAutoMovieModelJoint<Id>, D>[],
    // Such an animal also walks up walls, so its feet follow its body and not its weight.
    entity: stateLeggedRig<D>({
      entity: { root: build.root, effectors }, joints, sites: [], feet: effectors.map((
        { id },
      ) => id), hangs: false,
      paired: pairsOf(build),
      turned: build.bodies.flatMap(({ joint, paired }) =>
        joint?.type === "hinge" && paired !== true && joint.axis[0] === 0 ? [joint.id] : []),
    }),
  };
}

/** One copy of a part: its side, the sign of its `X` and its names' prefix. */
interface ICopy {
  side: "left" | "right" | undefined;
  sign: 1 | -1;
  prefix: string;
}

/** The part as it stands, or its left and right copies. */
function copiesOf(part: IJointedBuild.IPart): readonly ICopy[] {
  return part.paired
    ? [
        { side: "left", sign: 1, prefix: "left" },
        { side: "right", sign: -1, prefix: "right" },
      ]
    : [{ side: undefined, sign: 1, prefix: "" }];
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
  const turned = (range: IJointedBuild.IRange | undefined) =>
    range === undefined || sign > 0
      ? range
      : { min: -range.max, max: -range.min };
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
