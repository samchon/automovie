import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelPhysics,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import type { IQuadrupedProportionsBodyMass } from "./IQuadrupedProportionsBodyMass";
import type { IQuadrupedProportionsRay } from "./IQuadrupedProportionsRay";
import { QUADRUPED_BARREL_LATITUDES } from "./QUADRUPED_BARREL_LATITUDES";
import { QUADRUPED_BARREL_SIDES } from "./QUADRUPED_BARREL_SIDES";
import { declareQuadrupedEntity } from "./declareQuadrupedEntity";
import { declareQuadrupedHead } from "./declareQuadrupedHead";
import { declareQuadrupedJoints } from "./declareQuadrupedJoints";
import { declareQuadrupedLimb } from "./declareQuadrupedLimb";
import { declareQuadrupedSkin } from "./declareQuadrupedSkin";

/**
 * A four-legged animal's body, standing square on level ground and facing `+Z`
 * with the middle of its trunk over the origin.
 *
 * One bar per bone carries the mass and the contact, the joints turn those bars
 * and one coat covers the torso, the neck and the limbs. The trunk and the
 * hindquarters meet under the back at the line of the hip joints, and the trunk
 * is the root.
 *
 * Spread the parts, connections and joints into the animal's declaration beside
 * its own, and take `entity` and the physics' `shares` over as they stand.
 */
export function declareQuadrupedBody(props: IDeclareQuadrupedBodyProps): Required<
  Pick<
    IAutoMovieModelDeclaration<AutoMovieArchetypeQuadrupedBody.Bone>,
    "parts" | "connections" | "joints" | "entity"
  >
> &
  Pick<IAutoMovieModelPhysics, "shares"> {
  const { body, withers, girth, foot, ears } = props;
  const { croup } = body;
  const back: number = body.back * withers;
  const trunk: number = body.lengths.trunk * withers;
  const track: number = body.track.shoulders * withers;
  const headRadius: number = body.head.radius * withers;
  const { coat, tail } = body.colors;
  const mass: Readonly<IQuadrupedProportionsBodyMass> | undefined = body.mass;
  const weigh = (
    share: number | undefined,
  ): Pick<IAutoMovieModelElement, "share"> =>
    share === undefined ? {} : { share };

  const torso = {
    type: "oval",
    across: body.section.across * girth,
    along: body.section.along * girth,
    sides: QUADRUPED_BARREL_SIDES,
    latitudes: QUADRUPED_BARREL_LATITUDES,
  } as const;
  const loin: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: back - torso.along, z: -trunk / 2 },
  };
  const neck: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: back - body.neck.root * withers, z: trunk / 2 },
  };

  /** A place on the median plane above and behind the hip joints. */
  const behindHips = (
    rise: number,
    behind: number,
  ): IAutoMovieModelAnchor => ({
    part: AutoMovieArchetypeQuadrupedBody.BONES.leftHind[0],
    align: { y: "min" },
    axes: "model",
    offset: { x: -track, y: rise, z: -behind },
  });
  const quarters =
    croup === undefined
      ? {
          rise: 0,
          behind: body.buttock * withers - trunk - torso.along,
          depth: torso.along,
        }
      : {
          rise: croup.rise * withers,
          behind: croup.behind * withers,
          depth: croup.depth * withers,
        };
  const { dock } = body.tail;
  const tailRoot: IAutoMovieModelAnchor =
    typeof dock === "number"
      ? behindHips(
          quarters.rise + dock * torso.along,
          quarters.behind + dock * torso.along,
        )
      : behindHips(dock.rise * withers, dock.behind * withers);
  const { poll, nose } = body.head;
  const caudal: IQuadrupedProportionsRay | IOffset =
    "length" in body.tail
      ? body.tail
      : { rise: -body.tail.drop, ahead: -body.tail.back };
  const parts: IAutoMovieModelElement[] = [
    {
      id: "trunk",
      color: coat,
      opacity: 0,
      shape: {
        ...torso,
        from: loin,
        to: { part: null, offset: { ...loin.offset, z: trunk / 2 } },
        start: torso.along,
        end: torso.along,
      },
    },
    {
      id: "hindquarters",
      color: coat,
      opacity: 0,
      shape: {
        ...torso,
        from: loin,
        to: behindHips(quarters.rise, quarters.behind),
        start: quarters.depth,
        end: quarters.depth,
      },
    },
    {
      id: "withers",
      color: coat,
      shape: { type: "sphere", radius: body.withers * withers },
      ...weigh(mass?.withers),
    },
    {
      id: "neck",
      color: coat,
      opacity: 0,
      shape: {
        type: "strut",
        radius: body.neck.radius * withers,
        from: neck,
        to: reach(
          neck,
          "length" in poll
            ? poll
            : { rise: poll.rise + body.neck.root, ahead: poll.ahead },
          withers,
        ),
      },
      ...weigh(mass?.neck),
    },
    {
      id: "head",
      color: coat,
      shape: {
        type: "strut",
        radius: headRadius,
        round: true,
        from: { part: "neck", align: { y: "max" } },
        to: reach(
          { part: "neck", align: { y: "max" } },
          "length" in nose ? nose : { rise: -nose.drop, ahead: nose.ahead },
          withers,
        ),
      },
      ...(body.head.ears === undefined && ears === undefined
        ? weigh(mass?.head)
        : {}),
    },
    ...AutoMovieArchetypeQuadrupedBody.TAIL.map(
      (bone, k: number): IAutoMovieModelElement => {
        const root: IAutoMovieModelAnchor =
          k === 0
            ? tailRoot
            : {
                part: AutoMovieArchetypeQuadrupedBody.TAIL[k - 1]!,
                align: { y: "max" },
              };
        return {
          id: bone,
          color: tail,
          shape: {
            type: "strut",
            radius: body.tail.radius * withers,
            round: true,
            from: root,
            to: reach(
              root,
              caudal,
              withers / AutoMovieArchetypeQuadrupedBody.TAIL.length,
            ),
          },
          ...weigh(
            mass && mass.tail / AutoMovieArchetypeQuadrupedBody.TAIL.length,
          ),
        };
      },
    ),
  ];
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS)
    parts.push(
      ...declareQuadrupedLimb(limb, body, withers, {
        x: limb.startsWith("left") ? track : -track,
        z: limb.endsWith("Fore") ? trunk / 2 : -trunk / 2,
      }),
    );
  const head = declareQuadrupedHead(body, withers);
  parts.push(...head.parts, declareQuadrupedSkin(props));
  return {
    parts,
    connections: [
      {
        parent: {
          part: null,
          offset: {
            y: (1 - body.withers) * withers,
            z: trunk / 2 - body.withers * withers,
          },
        },
        child: { part: "withers" },
      },
      ...head.connections,
    ],
    joints: declareQuadrupedJoints(props),
    entity: declareQuadrupedEntity(body, foot, headRadius),
    ...(mass === undefined
      ? {}
      : {
          shares: [
            { parts: ["trunk", "hindquarters"], share: mass.trunk },
            ...(body.head.ears === undefined && ears === undefined
              ? []
              : [{ parts: ["head", "leftEar", "rightEar"], share: mass.head }]),
          ],
        }),
  };
}

/** A bar's far end from its near one, fractions of the height at the withers. */
interface IOffset {
  /** Above the near end. */
  rise: number;

  /** Ahead of the near end. */
  ahead: number;
}

/** The far end of an axial bar that leaves `from`, at the animal's size. */
function reach(
  from: IAutoMovieModelAnchor,
  bar: Readonly<IOffset> | Readonly<IQuadrupedProportionsRay>,
  scale: number,
): IAutoMovieModelAnchor {
  return "length" in bar
    ? {
        ...from,
        axes: "model",
        turn: { x: 90 - bar.pitch },
        reach: { y: bar.length * scale },
      }
    : {
        ...from,
        axes: "model",
        offset: {
          y: (from.offset?.y ?? 0) + bar.rise * scale,
          z: (from.offset?.z ?? 0) + bar.ahead * scale,
        },
      };
}
