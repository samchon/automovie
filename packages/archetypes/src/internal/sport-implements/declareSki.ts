import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntil } from "../rig-ties/shutUntil";
import { SPORT_COLORS } from "./SPORT_COLORS";
import { flexingDeck } from "./flexingDeck";

/**
 * One body through seven sections from the turned-up tip to the tail, narrowest
 * and highest under the boot, with a toe and a heel piece on it. The heel piece tips
 * back about its rear edge and lets the boot go. The tip is toward -Z.
 */
export function declareSki(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeSki.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSki.Affordance, Dimension> {
  const colors = { ...SPORT_COLORS.ski, ...params.colors };
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  const endThickness = quantity<Dimension>("endThickness");
  const waist = quantity<Dimension>("waist");
  const camber = quantity<Dimension>("camber");
  const stance = quantity<Dimension>("stance");
  const contact = quantity<Dimension>("contact");
  // Where the snow is met before and behind the boot.
  const front = sum(scaled(-0.5, length), quantity<Dimension>("tipLength"));
  const rear = difference(
    scaled(0.5, length),
    quantity<Dimension>("tailLength"),
  );
  const section = (
    z: Bind<number>,
    width: Bind<number>,
    y: Bind<number>,
    deep: Bind<number>,
  ): Bind<readonly IAutoMovieModelPoint[]> => {
    const left = scaled(-0.5, width);
    const right = scaled(0.5, width);
    const top = sum(y, deep);
    return [
      { x: left, y, z },
      { x: right, y, z },
      { x: right, y: top, z },
      { x: left, y: top, z },
    ];
  };
  // Sidecut and camber are parabolas with their vertex under the boot, so half
  // way to a contact a quarter of either has gone.
  const halfway = (
    end: Bind<number>,
    width: Bind<number>,
  ): Bind<readonly IAutoMovieModelPoint[]> =>
    section(
      scaled(0.5, sum(end, stance)),
      sum(scaled(0.75, waist), scaled(0.25, width)),
      scaled(0.75, camber),
      scaled(0.5, sum(thickness, endThickness)),
    );
  // On the ski's top and level, as a boot's sole is. The ray starts a little above it.
  const onTop = (z: Bind<number>): Bind<IAutoMovieModelAnchor> => ({
    part: "ski",
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
    cast: {
      from: { part: "ski", align: { y: "max" }, offset: { y: 0.01, z } },
      toward: { x: 0, y: -1, z: 0 },
    },
  });
  const pieces = [
    { id: "toe-piece", away: -1 },
    { id: "heel-piece", away: 1 },
  ] as const;
  const up = { x: 0, y: 1, z: 0 } as const;
  const flexing = params.flex === undefined
    ? null
    : flexingDeck<Dimension>({
        part: "ski",
        length,
        flex: quantity<Dimension>("flex"),
        middle: stance,
        stiff: sum(
          quantity<Dimension>("soleLength"),
          scaled(2, quantity<Dimension>("bindingLength")),
        ),
      });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "ski",
    name: "ski",
    draw,
    ...(flexing && { bends: [flexing.bend] }),
    parts: [
      {
        id: "ski",
        color: colors.ski,
        shape: {
          type: "loft",
          outer: [
            section(
              scaled(-0.5, length),
              quantity<Dimension>("endWidth"),
              quantity<Dimension>("tipRise"),
              endThickness,
            ),
            section(front, quantity<Dimension>("tip"), 0, endThickness),
            halfway(front, quantity<Dimension>("tip")),
            section(stance, waist, camber, thickness),
            halfway(rear, quantity<Dimension>("tail")),
            section(rear, quantity<Dimension>("tail"), 0, endThickness),
            section(
              scaled(0.5, length),
              quantity<Dimension>("endWidth"),
              quantity<Dimension>("tailRise"),
              endThickness,
            ),
          ],
        },
      },
      ...pieces.map(({ id }) => ({
        id,
        color: colors.binding,
        shape: {
          type: "box" as const,
          width: quantity<Dimension>("bindingWidth"),
          height: quantity<Dimension>("bindingHeight"),
          depth: quantity<Dimension>("bindingLength"),
        },
      })),
    ],
    connections: pieces.map(({ id, away }) => ({
      parent: onTop(
        sum(
          stance,
          scaled(
            scaled<Dimension>(0.5, away),
            sum(
              quantity<Dimension>("soleLength"),
              quantity<Dimension>("bindingLength"),
            ),
          ),
        ),
      ),
      child: { part: id, align: { y: "min" as const } },
    })),
    fits: [
      {
        parts: ["ski", "toe-piece", "heel-piece"],
        depth: scaled(0.5, sum(camber, thickness)),
      },
    ],
    joints: [
      {
        id: "heelLift",
        kind: "hinge",
        at: {
          part: "heel-piece",
          align: { y: "min", z: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity<Dimension>("heelLift"),
        carries: ["heel-piece"],
        rides: null,
      },
    ],
    // Its spring holds the boot down until it is stepped open or thrown off.
    rig: {
      channels: [releaseChannel("bindingRelease"), ...(flexing ? [flexing.channel] : [])],
      couplings: [shutUntil<Dimension>("heelLift", "bindingRelease", 0)],
    },
    sites: touching([
      {
        id: "stance",
        at: { part: "ski", offset: { y: sum(camber, thickness), z: stance } },
        width: waist,
        depth: quantity<Dimension>("soleLength"),
      },
      {
        id: "rest",
        at: { part: "ski", offset: { y: camber, z: stance } },
        width: waist,
        depth: contact,
      },
      {
        id: "leftEdge",
        at: {
          part: "ski",
          offset: { x: scaled(-0.5, waist), y: camber, z: stance },
          facing: { out: up, along: { x: 0, y: 0, z: 1 } },
        },
        length: contact,
      },
      {
        id: "rightEdge",
        at: {
          part: "ski",
          offset: { x: scaled(0.5, waist), y: camber, z: stance },
          facing: { out: up, along: { x: 0, y: 0, z: -1 } },
        },
        length: contact,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeSki.Dimension;

type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;
