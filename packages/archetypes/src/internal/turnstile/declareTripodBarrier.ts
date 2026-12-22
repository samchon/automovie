import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ITurnstileAssembly } from "./ITurnstileAssembly";

type Dimension = AutoMovieArchetypeTurnstile.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const ARMS = [0, 1, 2] as const;

/** Share of the arm its root in the head takes up before a hand has room. */
const ROOT: number = 0.25;

/**
 * Three arms on a hub that leans half a right angle out of the cabinet's inner
 * face and down. Each arm leans as far from the hub's axis, so one lies level
 * across the passage while the other two hang.
 */
export function declareTripodBarrier(): ITurnstileAssembly {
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
    parts: [
      {
        id: "hub",
        color: "#55595f",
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
        color: "#55595f",
        shape: { type: "sphere", radius: hubRadius },
      },
      ...ARMS.map(
        (k): Node<IAutoMovieModelElement> => ({
          id: `arm-${k}`,
          color: "#c9ced3",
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
    joints: [
      {
        id: "barrierArm",
        kind: "hinge",
        at: hubEnd,
        travel: 360,
        carries: ["hub", "head", ...ARMS.map((k) => `arm-${k}`)],
        rides: null,
      },
    ],
    sites: [
      {
        id: "armBar",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "arm-0",
          align: { y: { share: ROOT } },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        to: { part: "arm-0", align: { y: "max" } },
        grip: "power",
        aperture: armDiameter,
      },
      {
        id: "passageCorridor",
        kind: "aperture",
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
      {
        terms: { hubReach: 1, hubDiameter: -0.5 },
        minimum: 0,
        reason: "The hub's round head stands clear of the cabinet's face.",
      },
      {
        terms: { cabinetHeight: 1, armHeight: -1, hubReach: -1, hubDiameter: -1 },
        minimum: 0,
        reason: "The hub's root lies inside the cabinet below its top.",
      },
      {
        terms: { cabinetWidth: 1, hubDiameter: -1 },
        minimum: 0,
        reason: "The hub's root lies inside the cabinet's width.",
      },
      {
        terms: { armLength: 1, hubDiameter: -0.5 / ROOT },
        minimum: 0,
        reason: "The held run of the arm starts outside the hub's head.",
      },
    ],
  };
}
