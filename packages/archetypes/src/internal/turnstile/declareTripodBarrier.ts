import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ITurnstileBarrier } from "./ITurnstileBarrier";
import { tieTripodArms } from "./tieTripodArms";

type Dimension = AutoMovieArchetypeTurnstile.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const TURNS = [0, 1, 2] as const;
const ARMS: readonly string[] = TURNS.map((k) => `arm-${k}`);

/**
 * Three arms on a hub that leans half a right angle out of the cabinet's inner
 * face and down. Each arm leans as far from the hub's axis, so one lies level
 * across the passage while the other two hang.
 *
 * @param far Whether a cabinet closes the passage on the far side of the arms too.
 */
export function declareTripodBarrier(
  colors: Readonly<Record<AutoMovieArchetypeTurnstile.Colored, string>>,
  far: boolean,
): ITurnstileBarrier {
  const armHeight = quantity<Dimension>("armHeight");
  const armLength = quantity<Dimension>("armLength");
  const armDiameter = quantity<Dimension>("armDiameter");
  const hubReach = quantity<Dimension>("hubReach");
  const hubRadius: Value = scaled(0.5, quantity<Dimension>("hubDiameter"));
  const face: Value = scaled(-0.5, quantity<Dimension>("passageWidth"));
  const root: Value = sum(armHeight, hubReach);
  const hubEnd = {
    part: "hub",
    align: { y: "max" },
    axes: "model",
    facing: { out: { x: 1, y: -1, z: 0 }, along: { x: 1, y: 1, z: 0 } },
  } as const;
  return {
    name: "tripod turnstile",
    cabinets: far ? ["left", "right"] : ["right"],
    rig: tieTripodArms<Dimension>("barrierArm", 360),
    parts: [
      {
        id: "hub",
        color: colors.fittings,
        shape: {
          type: "strut",
          radius: hubRadius,
          // Starts inside the cabinet, so the leaning end leaves no gap.
          from: {
            part: null,
            offset: { x: difference(face, hubRadius), y: sum(root, hubRadius) },
          },
          to: {
            part: null,
            offset: { x: sum(face, hubReach), y: armHeight },
          },
        },
      },
      {
        id: "head",
        color: colors.fittings,
        shape: { type: "sphere", radius: hubRadius },
      },
      ...TURNS.map(
        (k): Node<IAutoMovieModelElement> => ({
          id: `arm-${k}`,
          color: colors.arms,
          roughness: 0.25,
          shape: {
            type: "strut",
            radius: scaled(0.5, armDiameter),
            round: true,
            from: { part: "head" },
            to: {
              part: "head",
              turn: { y: 120 * k, z: -45 },
              reach: { y: armLength },
            },
          },
        }),
      ),
    ],
    connections: [{ parent: hubEnd, child: { part: "head" } }],
    fits: [
      // The leaning hub enters the cabinet so its end leaves no gap.
      {
        parts: ["cabinet-right", "hub"],
        depth: scaled(1 + Math.SQRT1_2, hubRadius),
      },
      // The hub and its three arms meet at the round head's centre.
      {
        parts: ["hub", "head", ...ARMS],
        depth: {
          operator: "max",
          left: hubRadius,
          right: scaled(0.5, armDiameter),
        },
      },
    ],
    joints: [
      {
        id: "barrierArm",
        kind: "hinge",
        at: hubEnd,
        travel: 360,
        carries: ["hub", "head", ...ARMS],
        rides: null,
      },
    ],
    sites: [
      {
        // A hand has room from where the arm leaves the hub's round head.
        id: "armBar",
        symmetry: "round",
        at: {
          part: "arm-0",
          align: { y: "min" },
          offset: { x: hubRadius },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        to: { part: "arm-0", align: { y: "max" } },
        aperture: armDiameter,
      },
      {
        id: "passageCorridor",
        at: { part: null },
        width: quantity<Dimension>("passageWidth"),
        height: quantity<Dimension>("cabinetHeight"),
      },
    ],
    constraints: [
      {
        terms: { passageWidth: 1, hubReach: -1, armLength: -1, armDiameter: -0.5 },
        minimum: 0,
        reason: "The level arm stops short of the passage's far side.",
      },
      // A full turn ends where it starts, so these two rows keep the turning
      // arms off the floor and the cabinet.
      {
        terms: { armHeight: 1, armLength: -1, armDiameter: -0.5 },
        minimum: 0,
        reason: "An arm hanging straight down clears the floor.",
      },
      {
        terms: { hubReach: 1, armDiameter: -0.5 },
        minimum: 0,
        reason: "An arm hanging straight down clears the cabinet.",
      },
    ],
    relations: [
      { type: "above", things: ARMS },
      {
        type: "apart",
        things: ["head", ...ARMS],
        from: ["cabinet-right", "plinth-right"],
      },
      {
        type: "inside",
        things: [{ part: "hub", end: "y-min" }],
        of: "cabinet-right",
      },
      {
        type: "apart",
        things: ARMS.map((part) => ({ part, end: "y-max" as const })),
        from: ["head"],
      },
    ],
  };
}
