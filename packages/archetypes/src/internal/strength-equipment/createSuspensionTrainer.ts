import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSuspensionTrainer } from "../../models/gym/AutoMovieArchetypeSuspensionTrainer";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { SUSPENSION_TRAINER_UNITS } from "./SUSPENSION_TRAINER_UNITS";
import { declareSwivel } from "./declareSwivel";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/**
 * Two straps from one hung loop, each ending in a handle with a foot cradle under
 * it.
 *
 * Each strap turns any way about the loop. Its handle may also come nearer to
 * the loop than the strap is long, and the strap then hangs slack.
 */
export function createSuspensionTrainer(
  params: AutoMovieArchetypeSuspensionTrainer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.suspensionTrainer, ...params.colors };
  const height = quantity<Dimension>("height");
  const halfSpread = quantity<Dimension>("halfSpread");
  const webbing = quantity<Dimension>("webbing");
  const yoke = quantity<Dimension>("yoke");
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const cradle = quantity<Dimension>("cradle");
  const thin = scaled(0.5, webbing);
  const pivot = difference(height, quantity<Dimension>("anchor"));
  const level = difference(pivot, quantity<Dimension>("length"));
  const tread = difference(level, cradle);
  const sides = [
    {
      name: "left",
      side: 1,
      slack: "leftSlack",
      grip: "leftGrip",
      foot: "leftCradle",
      swing: "leftSwing",
      aim: "leftAim",
      twist: "leftTwist",
    },
    {
      name: "right",
      side: -1,
      slack: "rightSlack",
      grip: "rightGrip",
      foot: "rightCradle",
      swing: "rightSwing",
      aim: "rightAim",
      twist: "rightTwist",
    },
  ] as const;
  const across = (side: 1 | -1, end: 1 | -1) =>
    ({
      operator: "+",
      left: scaled(side, halfSpread),
      right: scaled(0.5 * end, handleLength),
    }) as const;

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "suspensionTrainer",
    name: "suspension trainer",
    draw: withReference<Dimension>({
      family: "suspensionTrainer",
      units: SUSPENSION_TRAINER_UNITS,
      seed,
      fixed: {
        height: params.height, anchor: params.anchor, length: params.length, spread: params.spread,
        webbing: params.webbing, thickness: params.thickness, yoke: params.yoke, handleLength: params.handleLength,
        handleDiameter: params.handleDiameter, cradle: params.cradle, mass: params.mass,
      },
      limits: authoredLimits<Dimension>(SUSPENSION_TRAINER_UNITS, {
        height: "The trainer hangs from a place over the floor.",
        anchor: "The two straps meet under what they hang from.",
        length: "The handles hang under the loop.",
        spread: "The two handles hang apart.",
        webbing: "A strap has a breadth.",
        yoke: "The strap parts over the handle.",
        handleLength: "A hand closes on the handle.",
        handleDiameter: "A hand closes round the handle.",
        cradle: "The foot's loop hangs under the handle.",
        mass: "The trainer is weighed.",
      }),
      laws: {
        halfSpread: scaled(0.5, quantity<Dimension>("spread")),
        drop: difference(quantity<Dimension>("length"), yoke),
        strap: { type: "distance", offsets: ["halfSpread", "drop"] },
        gather: difference(quantity<Dimension>("drop"), handleDiameter),
      },
      constraints: [
        { terms: { handleLength: 1, spread: -1 }, maximum: 0, reason: "The two handles hang clear of each other." },
        { terms: { yoke: 1, handleDiameter: 1, length: -1 }, maximum: 0, reason: "The strap is longer than its yoke." },
        { terms: { thickness: 1, webbing: -1 }, maximum: 0, reason: "The webbing is no thicker than it is broad." },
        { terms: { handleDiameter: 0.5, webbing: 0.5, cradle: -1 }, maximum: 0, reason: "A foot goes between the handle and its loop." },
        {
          terms: { anchor: 1, length: 1, cradle: 1, webbing: 0.5, height: -1 },
          maximum: 0, reason: "The foot loops hang clear of the floor.",
        },
      ],
    }, { thickness: THICKNESS }),
    parts: [
      {
        id: "loop", color: colors.straps,
        shape: {
          type: "strut", radius: thin,
          from: { part: null, offset: { y: height } }, to: { part: null, offset: { y: pivot } },
        },
      },
      ...sides.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => [
        {
          id: `handle-${name}`, color: colors.handles, surface: "rubber",
          shape: {
            type: "strut", radius: scaled(0.5, handleDiameter),
            from: { part: null, offset: { x: across(side, -1), y: level } },
            to: { part: null, offset: { x: across(side, 1), y: level } },
          },
        },
        {
          id: `cradle-${name}`, color: colors.straps, surface: "fabric",
          shape: {
            type: "strut", radius: thin,
            from: { part: null, offset: { x: across(side, -1), y: tread } },
            to: { part: null, offset: { x: across(side, 1), y: tread } },
          },
        },
      ]),
    ],
    joints: sides.flatMap((
      { name, side, slack, ...turns },
    ): Node<IAutoMovieModelJoint<Affordance>>[] => [
      ...declareSwivel<Affordance>(turns, { x: 1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, null).map(
        ({ facing, ...hinge }): Node<IAutoMovieModelJoint<Affordance>> => ({
          ...hinge, kind: "hinge", at: { part: null, offset: { y: pivot }, facing }, carries: [],
        }),
      ),
      {
        id: slack, kind: "slider",
        at: {
          part: null, offset: { x: scaled(side, halfSpread), y: level },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity<Dimension>("gather"),
        carries: [`handle-${name}`, `cradle-${name}`],
        rides: turns.twist,
      },
    ]),
    // Every strap starts at its handle, so it turns with the handle. The long one
    // lies broad across the body, the others broad fore and aft over the handle's ends.
    lines: sides.flatMap(({ name }): Node<IAutoMovieModelLine>[] => {
      const handle = { part: `handle-${name}`, axes: "model" } as const;
      const parting = { ...handle, offset: { y: yoke } } as const;
      const flat = (across: { x: number; y: number; z: number }) => ({
        width: webbing, thickness: quantity<Dimension>("thickness"), across,
      });
      const aft = flat({ x: 0, y: 0, z: 1 });
      return [
        {
          id: `strap-${name}`, color: colors.straps, section: flat({ x: 1, y: 0, z: 0 }), length: quantity<Dimension>("strap"),
          from: parting, to: { part: null, offset: { y: pivot } },
        },
        ...(["min", "max"] as const).flatMap((
          end,
        ): Node<IAutoMovieModelLine>[] => [
          {
            id: `yoke-${name}-${end}`, color: colors.straps, section: aft,
            from: parting, to: { ...handle, align: { y: end } },
          },
          {
            id: `foot-${name}-${end}`, color: colors.straps, section: aft,
            from: { ...handle, align: { y: end } }, to: { part: `cradle-${name}`, align: { y: end } },
          },
        ]),
      ];
    }),
    sites: touching([
      { id: "hang", at: { part: null, offset: { y: height } } },
      ...sides.flatMap((
        { name, grip, foot },
      ): Node<IAutoMovieModelSite<Affordance>>[] => [
        {
          id: grip, symmetry: "round",
          at: {
            part: `handle-${name}`, axes: "model",
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
          },
          aperture: handleDiameter, length: handleLength,
        },
        {
          id: foot, 
          at: {
            part: `cradle-${name}`, axes: "model", offset: { y: thin },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          width: handleLength, depth: webbing, length: cradle,
        },
      ]),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}
type Affordance = AutoMovieArchetypeSuspensionTrainer.Affordance;
type Dimension = AutoMovieArchetypeSuspensionTrainer.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Authored thickness of the webbing where none is stated, metres. */
const THICKNESS: number = 0.0025;
