import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import { tieTripodArms } from "../turnstile/tieTripodArms";
import { GATE_COLORS } from "./GATE_COLORS";

type Dimension = AutoMovieArchetypeGate.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** A cabinet at `+X` and the wing it would carry. */
const LEFT = {
  name: "left",
  joint: "leftWing",
  sign: 1,
  inner: "min",
  outer: "max",
} as const;

/** A cabinet at `-X` and the wing it would carry. */
const RIGHT = {
  name: "right",
  joint: "rightWing",
  sign: -1,
  inner: "max",
  outer: "min",
} as const;

/** The arm across the lane and the two that hang beside it. */
const ARMS = [
  { id: "arm", turn: 0 },
  { id: "arm-hanging-1", turn: 120 },
  { id: "arm-hanging-2", turn: 240 },
] as const;

/** The cabinets of each kind and the arms of its hub; without arms each cabinet has a wing. */
const KINDS: Readonly<
  Record<
    AutoMovieArchetypeGate.Kind,
    Readonly<{
      name: string;
      sides: readonly (typeof LEFT | typeof RIGHT)[];
      arms: readonly (typeof ARMS)[number][];
    }>
  >
> = {
  turnstile: { name: "turnstile", sides: [RIGHT], arms: ARMS },
  speedGate: { name: "speed gate", sides: [LEFT, RIGHT], arms: [] },
};

/**
 * Cabinets beside a lane: one at `-X` with a hub of three arms, or one on either
 * side with a wing each.
 *
 * The hub leans half a right angle out of the cabinet and down, and each arm
 * leans as far from the hub's axis, so one lies level across the lane while the
 * other two hang. A wing turns on a post beside its cabinet's face, so that it
 * stands open beside the face and not in it.
 */
export function declareGate(
  params: AutoMovieArchetypeGate.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
  { hub, wing }: AutoMovieArchetypeGate.IBuild,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGate.Affordance, Dimension> {
  const colors = { ...GATE_COLORS, ...params.colors };
  const { lane, id = "gate", location } = params;
  const passage = quantity<Dimension>("passage");
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const length = quantity<Dimension>("length");
  const barrier = quantity<Dimension>("barrier");
  const { name: label, sides, arms } = KINDS[params.kind];
  const armed: boolean = arms.length > 0;
  // From the lane's middle to a wing's axis, and from there to its free edge.
  const axis = difference<Dimension>(scaled(0.5, passage), scaled<Dimension>(0.5, wing.post));
  const leaf = difference<Dimension>(axis, scaled<Dimension>(0.5, wing.gap));
  const tall = difference<Dimension>(barrier, wing.foot);
  const face = scaled<Dimension>(-0.5, passage);
  // The tilted end of the shaft reaches the cabinet face at the edge of the disc.
  const tilt = 45;
  const rim = scaled<Dimension>(hub.radius, { function: "sin", of: tilt });
  const hubEnd = {
    part: "hub",
    align: { y: "max" },
    axes: "model",
    facing: { out: { x: 1, y: -1, z: 0 }, along: { x: 1, y: 1, z: 0 } },
  } as const;
  return {
    type: "model",
    id,
    location,
    name: lane === undefined ? label : `${label} ${lane} mm`,
    draw,
    parts: [
      ...sides.map(
        ({ name }): Node<IAutoMovieModelElement> => ({
          id: `cabinet-${name}`,
          color: colors.cabinet,
          shape: { type: "box", width, height, depth: length },
        }),
      ),
      ...(armed
        ? [
            {
              id: "hub",
              color: colors.metal,
              shape: {
                type: "strut" as const,
                radius: hub.radius,
                // Starts with its leaning end's rim on the cabinet's face, so
                // it leaves no gap and stays below the cabinet's top.
                from: {
                  part: null,
                  offset: {
                    x: difference<Dimension>(face, rim),
                    y: sum<Dimension>(barrier, sum<Dimension>(hub.reach, rim)),
                  },
                },
                to: {
                  part: null,
                  offset: { x: sum<Dimension>(face, hub.reach), y: barrier },
                },
              },
            },
            {
              id: "hub-head",
              color: colors.metal,
              shape: { type: "sphere" as const, radius: hub.radius },
            },
            ...arms.map(
              ({ id: arm, turn }): Node<IAutoMovieModelElement> => ({
                id: arm,
                color: colors.metal,
                shape: {
                  type: "strut",
                  radius: scaled(0.5, quantity("arm")),
                  from: { part: "hub-head" },
                  to: {
                    part: "hub-head",
                    turn: { y: turn, z: -tilt },
                    reach: { y: difference(quantity("reach"), hub.reach) },
                  },
                },
              }),
            ),
          ]
        : sides.flatMap(({ name }): Node<IAutoMovieModelElement>[] => [
            {
              id: `post-${name}`,
              color: colors.metal,
              shape: { type: "cylinder", radius: scaled<Dimension>(0.5, wing.post), height: tall },
            },
            {
              id: `wing-${name}`,
              color: colors.wing,
              shape: {
                type: "box",
                width: leaf,
                height: tall,
                depth: quantity("wing"),
              },
            },
          ])),
    ],
    connections: [
      ...sides.map(
        ({ name, sign, inner }): Node<IAutoMovieModelConnection> => ({
          parent: { part: null, offset: { x: scaled(scaled<never>(0.5, sign), passage) } },
          child: { part: `cabinet-${name}`, align: { x: inner, y: "min" } },
        }),
      ),
      ...(armed
        ? [{ parent: hubEnd, child: { part: "hub-head" } }]
        : sides.flatMap(
            ({ name, sign, outer }): Node<IAutoMovieModelConnection>[] => [
              {
                parent: {
                  part: null,
                  offset: { x: scaled(sign, axis), y: wing.foot },
                },
                child: { part: `post-${name}`, align: { y: "min" } },
              },
              {
                parent: { part: `post-${name}`, align: { y: "min" } },
                child: { part: `wing-${name}`, align: { x: outer, y: "min" } },
              },
            ],
          )),
    ],
    fits: armed
      ? [
          // The leaning hub enters the cabinet face so its rim leaves no gap.
          { parts: ["cabinet-right", "hub"], depth: scaled<Dimension>(2, rim) },
          // The hub and its three arms meet at the round head's centre.
          {
            parts: ["hub", "hub-head", ...arms.map((arm) => arm.id)],
            depth: {
              operator: "max",
              left: hub.radius,
              right: scaled(0.5, quantity("arm")),
            },
          },
        ]
      : sides.map(({ name }) => ({
          // Each wing is mounted on its post's axis.
          parts: [`post-${name}`, `wing-${name}`],
          depth: scaled<Dimension>(0.5, wing.post),
        })),
    joints: armed
      ? [
          {
            id: "barrierArm",
            kind: "hinge",
            at: hubEnd,
            travel: hub.turn,
            carries: ["hub", "hub-head", ...arms.map((arm) => arm.id)],
            rides: null,
          },
        ]
      : sides.map(
          ({
            name,
            joint,
            sign,
          }): Node<
            IAutoMovieModelJoint<AutoMovieArchetypeGate.Affordance>
          > => ({
            id: joint,
            kind: "hinge",
            at: {
              part: `post-${name}`,
              facing: {
                out: { x: 0, y: sign, z: 0 },
                along: { x: -sign, y: 0, z: 0 },
              },
            },
            travel: wing.swing,
            reverse: wing.swing,
            carries: [`post-${name}`, `wing-${name}`],
            rides: null,
          }),
        ),
    sites: touching([
      {
        id: "passage",
        at: { part: null },
        width: passage,
        height,
      },
      {
        id: "top",
        at: { part: "cabinet-right", align: { y: "max" } },
        width,
        depth: length,
      },
      ...(armed
        ? [
            {
              id: "armBar" as const,
              symmetry: "round" as const,
              // The outer half, clear of the hub.
              at: {
                part: "arm",
                axes: "model" as const,
                facing: { out: { x: 0, y: 1, z: 0 }, along: "y" as const },
              },
              to: { part: "arm", align: { y: "max" as const } },
              aperture: quantity<Dimension>("arm"),
            },
          ]
        : []),
    ]),
    rig: armed
      ? tieTripodArms<Dimension>("barrierArm", hub.turn)
      : {
          channels: [releaseChannel("release")],
          couplings: sides.map(({ joint }) =>
            AutoMovieArchetypeCoupling.hold({
              id: `${joint}Catch`, held: joint,
              while: [{ by: "release", from: 0, to: 0 }],
            }),
          ),
        },
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
