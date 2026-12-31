import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePullUpBar } from "../../../../templates/gym/AutoMovieArchetypePullUpBar";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { saggingSpan } from "../part-templates/saggingSpan";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { PULL_UP_BAR_BANDS } from "../training-apparatus/PULL_UP_BAR_BANDS";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

/** What stands where neither an author nor a norm states it, metres and kilograms. */
const STOCK: Readonly<
  Record<
    AutoMovieArchetypePullUpBar.Kind,
    Readonly<Partial<Record<AutoMovieArchetypePullUpBar.Dimension, number>>> &
      Readonly<Record<"upright" | "mass", number>>
  >
> = {
  gym: { height: 2.2, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5 },
  horizontalBar: { upright: 0.04, mass: 60 },
};

/**
 * A round bar along `X`, level between two uprights on floor plates.
 *
 * It runs on into each upright as far as the axis, and one with a `sag` gives between them.
 * Guys are taut, so each is a thin rod from the head of its upright to the floor.
 */
export function declarePullUpBarPart(
  input: AutoMovieArchetypePullUpBar.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypePullUpBar.Kind = input.kind ?? "gym";
  const size = (dimension: AutoMovieArchetypePullUpBar.Dimension): Measure | undefined => {
    const figure = PULL_UP_BAR_BANDS[kind][dimension];
    return figure !== undefined ? publishedSize(figure) : STOCK[kind][dimension];
  };
  // A gym bar without any cable dimensions stands free. Once the author
  // requests guys, use the same published dimensions as the horizontal bar.
  const guyed = kind === "horizontalBar" || input.guySpan !== undefined ||
    input.guyDepth !== undefined || input.guyDiameter !== undefined;
  const guy = (field: "guySpan" | "guyDepth" | "guyDiameter"): Measure =>
    input[field] ?? publishedSize(PULL_UP_BAR_BANDS.horizontalBar[field]!);
  const {
    length = size("length")!,
    diameter = size("diameter")!,
    upright = STOCK[kind].upright,
    massKg = STOCK[kind].mass,
    // Estimates: a plate of four radii of its post, 10 mm thick.
    plate = MEASURE.times(4, upright),
    plateThickness = 0.01,
    sag = size("sag"),
    material = "steel",
  } = input;
  const colors = { ...TRAINING_COLORS.pullUpBar, ...input.colors };
  const radius: Measure = MEASURE.times(0.5, diameter);
  // A norm measures the upper edge of the bar.
  const height: Measure =
    input.height ??
      (input.top !== undefined
        ? MEASURE.less(input.top, radius)
        : (size("height") ?? MEASURE.less(size("top")!, radius)));
  const axis: Measure = MEASURE.plus(MEASURE.times(0.5, length), upright);
  const head: Measure = MEASURE.plus(height, radius);
  const steel = { material, weight: { type: "allocated" } } as const;
  const dress = (piece: string) => dressOf(TRAINING_DRESSES.pullUpBar, piece);
  const post = (name: "left" | "right", side: 1 | -1): Record<string, IStandingBodies.Solid> => {
    const x: Measure = MEASURE.times(side, axis);
    return {
      [`${name}Upright`]: {
        ...steel,
        color: colors.frame,
        shape: roundRod(MEASURE.less(head, plateThickness), upright),
        at: [x, plateThickness, 0],
        drawing: dress(`upright-${name}`),
      },
      [`${name}Plate`]: {
        ...steel,
        color: colors.frame,
        shape: { type: "box", width: plate, height: plateThickness, depth: plate },
        at: [x, MEASURE.times(0.5, plateThickness), 0],
        drawing: dress(`plate-${name}`),
      },
      ...(guyed
        ? Object.fromEntries(
            ([["Front", 0.5], ["Rear", -0.5]] as const).map(
              ([way, ahead]): [string, IStandingBodies.Solid] => [
                `${name}${way}Guy`,
                {
                  ...steel,
                  color: colors.guys,
                  ...strutBetween(
                    [
                      MEASURE.times(MEASURE.times(0.5, side), guy("guySpan")),
                      MEASURE.times(0.5, guy("guyDiameter")),
                      MEASURE.times(ahead, guy("guyDepth")),
                    ],
                    // Made fast just under the top of the post.
                    [x, MEASURE.less(head, MEASURE.times(0.5, guy("guyDiameter"))), 0],
                    MEASURE.times(0.5, guy("guyDiameter")),
                  ),
                },
              ],
            ),
          )
        : {}),
    };
  };
  const bar = saggingSpan({
    name: "bar",
    on: "frame",
    middle: [0, height, 0],
    along: "x",
    length: MEASURE.times(2, axis),
    sag,
    rod: (reach) => ({ ...steel, color: colors.bar, shape: roundRod(reach, radius) }),
    drawing: dress("bar"),
    sites: {
      bar: {
        at: [0, height, 0],
        surface: { type: "span", length, radius },
        holds: { turnX: { type: "open" } },
      },
    },
  });
  const assembly = declareStandingBodies({
    base: "frame",
    bodies: {
      frame: {
        ...bar.body,
        solids: { ...post("left", 1), ...post("right", -1), ...bar.body.solids },
      },
      ...bar.bodies,
    },
    joints: bar.joints,
    totalKg: massKg,
  });
  const bends = bar.bends;
  return bends.length ? { ...assembly, bends } : assembly;
}
