import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWristRoller } from "../../models/gym/AutoMovieArchetypeWristRoller";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { stroked } from "../rig-ties/stroked";
import { WRIST_ROLLER_UNITS } from "./WRIST_ROLLER_UNITS";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/**
 * A bar along `X` with a strap that winds round its middle and lifts a clip.
 *
 * The strap leaves the bar on the side away from the user. It winds at the
 * middle's own radius, so the clip rises by the arc the bar turns.
 */
export function createWristRoller(
  params: AutoMovieArchetypeWristRoller.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.wristRoller, ...params.colors };
  const diameter = quantity<Dimension>("diameter");
  const hand = quantity<Dimension>("hand");
  const strap = quantity<Dimension>("strap");
  const rise = quantity<Dimension>("rise");
  const middle = scaled(0.5, quantity<Dimension>("middle"));
  const wound = scaled(0.5, quantity<Dimension>("core"));
  const cord = scaled(0.5, quantity<Dimension>("cord"));
  const end = scaled(-1, strap);
  const hook = scaled(-1, sum(strap, quantity<Dimension>("clip")));
  const hands = [
    { id: "leftGrip", part: "grip-left", side: 1 },
    { id: "rightGrip", part: "grip-right", side: -1 },
  ] as const;

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "wristRoller",
    name: "wrist roller",
    draw: {
      family: "wristRoller",
      units: WRIST_ROLLER_UNITS,
      seed,
      fixed: {
        length: params.length, diameter: params.diameter, hand: params.hand, core: params.core,
        strap: params.strap, cord: params.cord, clip: params.clip, mass: params.mass,
      },
      limits: authoredLimits<Dimension>(WRIST_ROLLER_UNITS, {
        length: "A bar has two ends.",
        diameter: "A hand closes round the grip.",
        hand: "A hand closes on the grip.",
        core: "The strap winds round the middle.",
        strap: "The strap hangs down.",
        cord: "The strap has a thickness.",
        clip: "The clip takes the load.",
        mass: "The roller is weighed.",
      }),
      laws: {
        middle: difference(quantity<Dimension>("length"), scaled(2, hand)),
        rise: difference(strap, quantity<Dimension>("core")),
      },
      constraints: [
        { terms: { hand: 2, cord: 1, length: -1 }, maximum: 0, reason: "The strap winds between the two hands." },
        { terms: { core: 1, strap: -1 }, maximum: 0, reason: "The strap hangs under the bar." },
      ],
    },
    parts: [
      {
        id: "middle", color: colors.bar,
        shape: {
          type: "strut", radius: wound,
          from: { part: null, offset: { x: scaled(-1, middle) } }, to: { part: null, offset: { x: middle } },
        },
      },
      ...hands.map(({ part, side }): Node<IAutoMovieModelElement> => ({
        id: part, color: colors.grips, surface: "rubber",
        shape: {
          type: "strut", radius: scaled(0.5, diameter),
          from: { part: null, offset: { x: scaled(side, middle) } },
          to: { part: null, offset: { x: scaled(side, sum(middle, hand)) } },
        },
      })),
      {
        id: "clip", color: colors.bar,
        shape: {
          type: "strut", radius: cord,
          from: { part: null, offset: { y: end, z: wound } }, to: { part: null, offset: { y: hook, z: wound } },
        },
      },
    ],
    joints: touching([
      {
        // The top of the bar comes toward the user as the strap winds up.
        id: "turn", kind: "hinge",
        at: { part: null, facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } } },
        travel: { arc: rise, radius: wound },
        carries: ["middle", "grip-left", "grip-right"],
        rides: null,
      },
      {
        id: "raise", kind: "slider",
        at: {
          part: null, offset: { y: end, z: wound },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: rise,
        carries: ["clip"],
        rides: null,
      },
    ]),
    rig: { couplings: [stroked<Dimension>("raise", "turn")] },
    lines: [
      {
        id: "strap", color: colors.strap, radius: cord,
        from: { part: null, offset: { z: wound } }, to: { part: "clip", align: { y: "min" } },
      },
    ],
    sites: touching([
      ...hands.map(({ id, side }): Node<IAutoMovieModelSite<Affordance>> => ({
        id, symmetry: "round", rides: "turn",
        at: {
          part: null, offset: { x: scaled(side, sum(middle, scaled(0.5, hand))) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: diameter, length: hand,
      })),
      { id: "load", rides: "raise", at: { part: null, offset: { y: hook, z: wound } } },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
type Affordance = AutoMovieArchetypeWristRoller.Affordance;
type Dimension = AutoMovieArchetypeWristRoller.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
