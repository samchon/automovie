import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelPhysics,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import type { ILeggedContact } from "../entity-rigs/ILeggedContact";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import type { IQuadrupedProportionsBodyMass } from "./IQuadrupedProportionsBodyMass";
import type { IQuadrupedProportionsRay } from "./IQuadrupedProportionsRay";
import { QUADRUPED_LIMB_PLACES } from "./QUADRUPED_LIMB_PLACES";
import { declareQuadrupedContacts } from "./declareQuadrupedContacts";
import { declareQuadrupedFrame } from "./declareQuadrupedFrame";
import { declareQuadrupedHead } from "./declareQuadrupedHead";
import { declareQuadrupedJoints } from "./declareQuadrupedJoints";
import { declareQuadrupedLimb } from "./declareQuadrupedLimb";
import { declareQuadrupedSkin } from "./declareQuadrupedSkin";
import { measureQuadruped } from "./measureQuadruped";

/**
 * A four-legged animal's body, standing square on level ground and facing `+Z`
 * with the middle of its trunk over the origin.
 *
 * One bar per bone carries the mass and the contact, the joints turn those bars
 * and one coat covers the torso, the neck and the limbs. The trunk and the
 * hindquarters meet under the back at the line of the hip joints, and the trunk
 * is the root.
 *
 * Spread the parts, connections, unknown measures, equations and joints into the animal's declaration beside
 * its own, state its `contacts` in the rig with the trunk as root, and take the physics'
 * `shares` over as they stand.
 *
 * Its bones are named, one trunk with four limbs, a neck, a head and a tail.
 */
export function declareQuadrupedBody(props: IDeclareQuadrupedBodyProps): Required<
  Pick<
    IAutoMovieModelDeclaration<AutoMovieArchetypeQuadrupedBody.Bone>,
    "parts" | "connections" | "fits" | "unknowns" | "equations" | "joints"
  >
> &
  Pick<IAutoMovieModelPhysics, "shares"> & {
    /** Where it touches the world. */
    readonly contacts: readonly ILeggedContact<string>[];
  } {
  const { body, withers, section, ears } = props;
  const { croup } = body;
  const ofHeight = (share: Value): Value => MEASURE.times(share, withers);
  /** The same measure the other way along its axis. */
  const opposite = (value: Value): Value => MEASURE.times(-1, value);
  const back: Value = ofHeight(body.back);
  const { trunk, track } = declareQuadrupedFrame(props);
  /** From the middle of the trunk to either end of its axis. */
  const middle: Value = scaled(0.5, trunk);
  const behind: Value = scaled(-0.5, trunk);
  const headRadius = measureQuadruped(body.head.radius, withers);
  const humpRadius: Value = ofHeight(body.withers);
  const { coat, tail } = body.colors;
  const mass: Readonly<IQuadrupedProportionsBodyMass> | undefined = body.mass;
  const weigh = (
    share: Value | undefined,
  ): Pick<Part, "share"> =>
    share === undefined ? {} : { share };

  const torso = {
    type: "oval",
    ...section,
  } as const;
  /** A barrel's half-depth under the back. */
  const loin: Anchor = {
    part: null,
    offset: { y: back, z: behind },
    reach: { y: scaled(-1, torso.along) },
  };
  /** The top of the trunk's front end. */
  const shoulder: Anchor = {
    part: null,
    offset: { y: back, z: middle },
  };
  /** The neck's root, its depth below the back. */
  const neck: Anchor = {
    part: null,
    cast: {
      from: shoulder,
      toward: { x: 0, y: -1, z: 0 },
      stop: { distance: ofHeight(body.neck.root), from: shoulder },
    },
  };

  /** A place on the median plane above and ahead of the hip joints. */
  const fromHips = (rise: Value, ahead: Value): Anchor => ({
    part: AutoMovieArchetypeQuadrupedBody.BONES.leftHind[0],
    align: { y: "min" },
    axes: "model",
    offset: { x: scaled(-1, track), y: rise, z: ahead },
  });
  /**
   * Where the chest ends ahead, at the height of the hips: the trunk's rounded
   * end, a half-depth ahead of the shoulders.
   */
  const chest: Anchor = {
    ...fromHips(0, trunk),
    reach: { z: torso.along },
  };
  // Without a croup of its own, the rounded end of the hindquarters reaches the
  // buttock, its length behind the chest, so its axis ends a half-depth ahead.
  const quarters: { end: Anchor; depth: Value } =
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
          end: fromHips(croup.rise, opposite(ofHeight(croup.behind))),
          depth: croup.depth,
        };
  const { dock } = body.tail;
  /** The share of the barrel's half-depth a tail's root stands off. */
  const docked: Value = typeof dock === "number"
    ? scaled(dock, torso.along)
    : 0;
  // A share of the barrel's half-depth up and back from the hindquarters' end.
  const tailRoot: Anchor =
    typeof dock === "number"
      ? {
          part: "hindquarters",
          align: { y: "max" },
          axes: "model",
          offset: { y: docked, z: scaled(-1, docked) },
        }
      : fromHips(ofHeight(dock.rise), opposite(ofHeight(dock.behind)));
  const { poll, nose } = body.head;
  const caudal: IQuadrupedProportionsRay | IOffset =
    "length" in body.tail
      ? body.tail
      : {
          rise: opposite(body.tail.drop),
          ahead: opposite(body.tail.back),
        };
  const parts: Part[] = [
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
        radius: measureQuadruped(body.neck.radius, withers),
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
        to: "length" in nose
          ? reach({ part: "neck", align: { y: "max" } }, nose, withers)
          : {
              part: "neck",
              align: { y: "max" },
              axes: "model",
              reach: {
                y: scaled(-1, { dimension: "noseDrop" }),
                z: { dimension: "noseAhead" },
              },
            },
      },
      ...(body.head.ears === undefined && ears === undefined
        ? weigh(mass?.head)
        : {}),
    },
    ...AutoMovieArchetypeQuadrupedBody.TAIL.map(
      (bone, k: number): Part => {
        const root: Anchor =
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
            radius: measureQuadruped(body.tail.radius, withers),
            round: true,
            from: root,
            to: reach(
              root,
              caudal,
              withers,
              AutoMovieArchetypeQuadrupedBody.TAIL.length,
            ),
          },
          ...weigh(
            mass && { operator: "/", left: mass.tail, right: AutoMovieArchetypeQuadrupedBody.TAIL.length },
          ),
        };
      },
    ),
  ];
  const limbs = AutoMovieArchetypeQuadrupedBody.LIMBS.map((limb) =>
    declareQuadrupedLimb(limb, body, withers, {
      x: scaled(QUADRUPED_LIMB_PLACES[limb].across, track),
      z: scaled(QUADRUPED_LIMB_PLACES[limb].ahead, trunk),
    }),
  );
  parts.push(...limbs.flatMap((limb) => limb.parts));
  const head = declareQuadrupedHead(body, withers);
  parts.push(...head.parts, declareQuadrupedSkin(props));
  const tailRadius = measureQuadruped(body.tail.radius, withers);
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
    fits: [
      ...head.fits,
      ...AutoMovieArchetypeQuadrupedBody.TAIL.slice(1).map((bone, index) => ({
        parts: [AutoMovieArchetypeQuadrupedBody.TAIL[index]!, bone],
        depth: scaled(2, tailRadius),
      })),
    ],
    unknowns: limbs.flatMap(({ unknowns }) => unknowns),
    equations: limbs.flatMap(({ equations }) => equations),
    // The nostrils have no joint of their own. Carry the pieces fixed to
    // the skull beside any headgear the caller attached.
    joints: declareQuadrupedJoints({
      ...props,
      carried: {
        ...props.carried,
        head: [
          ...(props.carried?.head ?? []),
          ...(body.head.nostrils === undefined ? [] : ["leftNostril", "rightNostril"]),
        ],
      },
    }),
    contacts: declareQuadrupedContacts(body, props.muzzleRadius),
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
type Value = IAutoMovieModelDeclaration.IBind<number, string>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string>;

/** A bar's far end from its near one, fractions of the height at the withers. */
interface IOffset {
  /** Above the near end. */
  rise: Value;

  /** Ahead of the near end. */
  ahead: Value;
}

/**
 * The far end of an axial bar that leaves `from`, at the animal's size. `from`
 * states no `reach` of its own.
 */
function reach(
  from: Anchor,
  bar: Readonly<IOffset> | Readonly<IQuadrupedProportionsRay>,
  scale: Value,
  links: number = 1,
): Anchor {
  const step = (full: Value): Value => ({ operator: "/", left: full, right: links });
  return "length" in bar
    ? {
        ...from,
        axes: "model",
        turn: { x: MEASURE.less(90, bar.pitch) },
        reach: { y: step(measureQuadruped(bar.length, scale)) },
      }
    : {
        ...from,
        axes: "model",
        reach: {
          y: step(MEASURE.times(bar.rise, scale)),
          z: step(MEASURE.times(bar.ahead, scale)),
        },
      };
}
