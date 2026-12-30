import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { STAGE_FOOTWEAR_COLORS } from "./STAGE_FOOTWEAR_COLORS";

type Dimension = AutoMovieArchetypeStageFootwear.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** What each kind is called. */
const NAMES: Readonly<Record<AutoMovieArchetypeStageFootwear.Kind, string>> = {
  shoe: "stage slip-on shoe",
  sock: "stage ankle sock",
};

/** An outline drawn in X and Z and raised along Y. */
const LEVEL = { x: 90 } as const;

/**
 * A sole with a rounded toe, two side walls, a heel wall and a toe wall round a
 * clear foot cavity, and a round pull loop on two stays behind the heel.
 */
export function declareStageFootwear(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeStageFootwear.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageFootwear.Affordance,
  Dimension
> {
  const { kind } = params;
  const { upper: color, pull } = {
    ...STAGE_FOOTWEAR_COLORS[kind],
    ...params.colors,
  };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const wall = quantity<Dimension>("wall");
  const sole = quantity<Dimension>("soleThickness");
  const toe = quantity<Dimension>("toeDepth");
  const seat = quantity<Dimension>("heelSeat");
  const span = quantity<Dimension>("pullSpan");
  const half = { x: scaled(0.5, width), z: scaled(0.5, length) };
  const outer = { x: sum(half.x, wall), z: sum(half.z, wall) };
  /** Where the side walls end and the toe begins to round. */
  const bend = difference(half.z, toe);
  const rim = sum(sole, height);
  /** Half an ellipse over the toe, from the `+X` side to the other or back. */
  const arch = (x: Bind, y: Bind, back: boolean) => ({
    center: { x: 0, y: bend },
    radii: { x, y },
    from: back ? 180 : 0,
    to: back ? 0 : 180,
    segments: 12,
  });
  const uppers = [
    { id: "left-upper", grip: "leftGrip", out: 1 },
    { id: "right-upper", grip: "rightGrip", out: -1 },
  ] as const;
  const beside = scaled(0.5, sum(width, wall));
  // The pull loop's two ends above the upper and behind the heel.
  const [left, right] = ([0.5, -0.5] as const).map(
    (end) =>
      ({
        part: "heel",
        align: { y: "max", z: "min" },
        offset: {
          x: scaled(end, span),
          y: quantity<Dimension>("pullRise"),
          z: scaled(-1, quantity<Dimension>("pullBack")),
        },
      }) as const,
  );
  const stay = scaled(0.5, quantity<Dimension>("stayDiameter"));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? `stage-${kind}`,
    name: NAMES[kind],
    draw,
    parts: [
      {
        id: "sole",
        ...sheetOf(params.sheet, "y", ["wear"]),
        color,
        shape: {
          type: "extrusion",
          depth: sole,
          outer: [
            { x: scaled(-1, outer.x), y: scaled(-1, outer.z) },
            { x: outer.x, y: scaled(-1, outer.z) },
            arch(outer.x, sum(toe, wall), false),
          ],
        },
      },
      ...uppers.map(
        ({ id, grip }) =>
          ({
            id,
            ...sheetOf(params.sheet, "y", [grip]),
            color,
            shape: {
              type: "box",
              width: wall,
              height,
              depth: sum(bend, outer.z),
            },
          }) as const,
      ),
      {
        id: "toe",
        ...sheetOf(params.sheet, "z", ["mouth"]),
        color,
        shape: {
          type: "extrusion",
          depth: height,
          outer: [
            arch(outer.x, sum(toe, wall), false),
            arch(half.x, toe, true),
          ],
        },
      },
      {
        id: "heel",
        ...sheetOf(params.sheet, "y", ["grip"]),
        color,
        shape: { type: "box", width, height, depth: wall },
      },
      {
        id: "left-pull-stay",
        color,
        shape: {
          type: "strut",
          radius: stay,
          from: { part: "heel", offset: { x: scaled(0.5, span) } },
          to: left!,
        },
      },
      {
        id: "right-pull-stay",
        color,
        shape: {
          type: "strut",
          radius: stay,
          from: { part: "heel", offset: { x: scaled(-0.5, span) } },
          to: right!,
        },
      },
      {
        id: "pull",
        color: pull,
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity<Dimension>("pullDiameter")),
          from: right!,
          to: left!,
        },
      },
    ],
    // The pull's stays start inside the heel, and it ends in them.
    fits: [
      { parts: ["heel", "left-pull-stay", "right-pull-stay"], depth: scaled(0.5, wall) },
      {
        parts: ["pull", "left-pull-stay", "right-pull-stay"],
        depth: { operator: "max", left: stay, right: scaled(0.5, quantity<Dimension>("pullDiameter")) },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(0.5, sole) },
          turn: LEVEL,
        },
        child: { part: "sole" },
      },
      {
        parent: {
          part: null,
          offset: { y: sum(sole, scaled(0.5, height)) },
          turn: LEVEL,
        },
        child: { part: "toe" },
      },
      ...uppers.map(
        ({ id, out }) =>
          ({
            parent: {
              part: null,
              offset: {
                x: scaled(out, beside),
                y: sole,
                z: scaled(-1, outer.z),
              },
            },
            child: { part: id, align: { y: "min", z: "min" } },
          }) as const,
      ),
      {
        parent: {
          part: null,
          offset: { y: sole, z: scaled(-1, outer.z) },
        },
        child: { part: "heel", align: { y: "min", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "pull",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        aperture: quantity<Dimension>("pullDiameter"),
        length: span,
      },
      // A hand beside the heel pinches the wall at its rim: the palm on its outer face, the fingers toward the heel.
      ...uppers.map(
        ({ id: upper, grip, out }) =>
          ({
            id: grip,
            symmetry: "none",
            at: {
              part: upper,
              align: { y: "max", z: "min" },
              offset: { z: sum(wall, seat) },
              facing: {
                out: { x: out, y: 0, z: 0 },
                along: { x: 0, y: -1, z: 0 },
              },
            },
            aperture: wall,
          }) as const,
      ),
      {
        id: "mouth",
        at: {
          part: null,
          offset: { y: rim, z: half.z },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width,
        height: length,
      },
      {
        id: "wear",
        at: {
          part: null,
          offset: { y: sole, z: difference(seat, half.z) },
        },
      },
    ]),
    rig: { symmetries: sidesAlike([["leftGrip", "rightGrip"]]) },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "soft",
    },
  };
}
