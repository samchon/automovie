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
import { ratioQuadrupedMeasure } from "./ratioQuadrupedMeasure";
import { scaleQuadrupedMeasure } from "./scaleQuadrupedMeasure";
import { sumQuadrupedMeasures } from "./sumQuadrupedMeasures";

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
  const ofHeight = (share: number): number =>
    scaleQuadrupedMeasure(share, withers);
  /** The same measure the other way along its axis. */
  const opposite = (value: number): number => scaleQuadrupedMeasure(value, -1);
  const back: number = ofHeight(body.back);
  const trunk: number = ofHeight(body.lengths.trunk);
  /** From the middle of the trunk to either end of its axis. */
  const middle: number = scaleQuadrupedMeasure(trunk, 0.5);
  const track: number = ofHeight(body.track.shoulders);
  const headRadius: number = ofHeight(body.head.radius);
  const humpRadius: number = ofHeight(body.withers);
  const { coat, tail } = body.colors;
  const mass: Readonly<IQuadrupedProportionsBodyMass> | undefined = body.mass;
  const weigh = (
    share: number | undefined,
  ): Pick<IAutoMovieModelElement, "share"> =>
    share === undefined ? {} : { share };

  const torso = {
    type: "oval",
    across: scaleQuadrupedMeasure(body.section.across, girth),
    along: scaleQuadrupedMeasure(body.section.along, girth),
    sides: QUADRUPED_BARREL_SIDES,
    latitudes: QUADRUPED_BARREL_LATITUDES,
  } as const;
  /** A barrel's half-depth under the back. */
  const loin: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: back, z: opposite(middle) },
    reach: { y: opposite(torso.along) },
  };
  /** The top of the trunk's front end. */
  const shoulder: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: back, z: middle },
  };
  /** The neck's root, its depth below the back. */
  const neck: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: shoulder,
      toward: { x: 0, y: -1, z: 0 },
      stop: { distance: ofHeight(body.neck.root), from: shoulder },
    },
  };

  /** A place on the median plane above and behind the hip joints. */
  const behindHips = (
    rise: number,
    behind: number,
  ): IAutoMovieModelAnchor => ({
    part: AutoMovieArchetypeQuadrupedBody.BONES.leftHind[0],
    align: { y: "min" },
    axes: "model",
    offset: { x: opposite(track), y: rise, z: opposite(behind) },
  });
  /**
   * Where the chest ends ahead, at the height of the hips: the trunk's rounded
   * end, a half-depth ahead of the shoulders.
   */
  const chest: IAutoMovieModelAnchor = {
    ...behindHips(0, opposite(trunk)),
    reach: { z: torso.along },
  };
  // Without a croup of its own, the rounded end of the hindquarters reaches the
  // buttock, its length behind the chest, so its axis ends a half-depth ahead.
  const quarters: { end: IAutoMovieModelAnchor; depth: number } =
    croup === undefined
      ? {
          end: {
            part: null,
            cast: {
              from: chest,
              toward: { x: 0, y: 0, z: -1 },
              stop: { distance: ofHeight(body.buttock), from: chest },
            },
          },
          depth: torso.along,
        }
      : {
          end: behindHips(ofHeight(croup.rise), ofHeight(croup.behind)),
          depth: ofHeight(croup.depth),
        };
  const { dock } = body.tail;
  /** The share of the barrel's half-depth a tail's root stands off. */
  const docked: number =
    typeof dock === "number"
      ? scaleQuadrupedMeasure(dock, torso.along)
      : 0;
  // A share of the barrel's half-depth up and back from the hindquarters' end.
  const tailRoot: IAutoMovieModelAnchor =
    typeof dock === "number"
      ? {
          part: "hindquarters",
          align: { y: "max" },
          axes: "model",
          offset: { y: docked, z: opposite(docked) },
        }
      : behindHips(ofHeight(dock.rise), ofHeight(dock.behind));
  const { poll, nose } = body.head;
  const caudal: IQuadrupedProportionsRay | IOffset =
    "length" in body.tail
      ? body.tail
      : {
          rise: opposite(body.tail.drop),
          ahead: opposite(body.tail.back),
        };
  const parts: IAutoMovieModelElement[] = [
    {
      id: "trunk",
      color: coat,
      opacity: 0,
      shape: {
        ...torso,
        from: loin,
        to: { ...loin, offset: { y: back, z: middle } },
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
        to: quarters.end,
        start: quarters.depth,
        end: quarters.depth,
      },
    },
    {
      id: "withers",
      color: coat,
      shape: { type: "sphere", radius: humpRadius },
      ...weigh(mass?.withers),
    },
    {
      id: "neck",
      color: coat,
      opacity: 0,
      shape: {
        type: "strut",
        radius: ofHeight(body.neck.radius),
        from: neck,
        // A poll stated by its place rises from the back, not from the root.
        to:
          "length" in poll
            ? reach(neck, poll, withers)
            : reach(shoulder, poll, withers),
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
          "length" in nose
            ? nose
            : { rise: opposite(nose.drop), ahead: nose.ahead },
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
            radius: ofHeight(body.tail.radius),
            round: true,
            from: root,
            to: reach(
              root,
              caudal,
              ratioQuadrupedMeasure(
                withers,
                AutoMovieArchetypeQuadrupedBody.TAIL.length,
              ),
            ),
          },
          ...weigh(
            mass &&
              ratioQuadrupedMeasure(
                mass.tail,
                AutoMovieArchetypeQuadrupedBody.TAIL.length,
              ),
          ),
        };
      },
    ),
  ];
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS)
    parts.push(
      ...declareQuadrupedLimb(limb, body, withers, {
        x: limb.startsWith("left") ? track : opposite(track),
        z: limb.endsWith("Fore") ? middle : opposite(middle),
      }),
    );
  const head = declareQuadrupedHead(body, withers);
  parts.push(...head.parts, declareQuadrupedSkin(props));
  return {
    parts,
    connections: [
      {
        // The hump's sphere touches the height at the withers and lies its
        // radius behind the shoulders.
        parent: {
          part: null,
          offset: { y: withers, z: middle },
          reach: { y: opposite(humpRadius), z: opposite(humpRadius) },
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

/**
 * The far end of an axial bar that leaves `from`, at the animal's size. `from`
 * states no `reach` of its own.
 */
function reach(
  from: IAutoMovieModelAnchor,
  bar: Readonly<IOffset> | Readonly<IQuadrupedProportionsRay>,
  scale: number,
): IAutoMovieModelAnchor {
  return "length" in bar
    ? {
        ...from,
        axes: "model",
        turn: { x: sumQuadrupedMeasures([1, 90], [-1, bar.pitch]) },
        reach: { y: scaleQuadrupedMeasure(bar.length, scale) },
      }
    : {
        ...from,
        axes: "model",
        reach: {
          y: scaleQuadrupedMeasure(bar.rise, scale),
          z: scaleQuadrupedMeasure(bar.ahead, scale),
        },
      };
}
