import { CHOPSTICKS_REFERENCE } from "./CHOPSTICKS_REFERENCE";
import { CHOPSTICKS_COLORS } from "./CHOPSTICKS_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import type { AutoMovieArchetypeChopsticks } from "../../../templates/props/AutoMovieArchetypeChopsticks";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** One stick along `+Z`, or a pair whose upper stick hinges at `pinch` to close on the tips. */
export function declareChopsticksPart(
  params: AutoMovieArchetypeChopsticks.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeChopsticks.REFERENCE = CHOPSTICKS_REFERENCE;
  const colors: typeof AutoMovieArchetypeChopsticks.COLORS = CHOPSTICKS_COLORS;
  const pair: boolean = params.kind !== "single";
  const length: Measure = params.length ?? reference.length;
  const diameter: Measure = params.diameter ?? reference.diameter;
  const hold: Measure =
    params.hold ?? AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(1, 3), length]);
  const gripLength: Measure = params.gripLength ?? reference.gripLength;
  const spread: Measure = params.spread ?? reference.spread;
  const authored: boolean =
    params.length !== undefined ||
    params.diameter !== undefined ||
    params.hold !== undefined ||
    params.gripLength !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined =
    params.kg ?? (authored ? undefined : AutoMovieArchetypeMeasure.product([pair ? 1 : 0.5, reference.mass]));
  const color: string = params.colors?.sticks ?? colors.sticks;
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const tip: Measure = AutoMovieArchetypeMeasure.difference(length, radius);
  const baseMatter = allocated
    ? AutoMovieArchetypeMatter.shared("wood")
    : AutoMovieArchetypeMatter.weighed("wood");

  const lowerLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.straight({
      matter: { ...baseMatter, color },
      length,
      radius,
    }),
    sites: {
      grip: {
        frame: { type: "facing", xyz: [0, hold, 0], out: [0, 0, 1], along: [0, 1, 0] },
        surface: { type: "span", length: gripLength, radius },
        material: "wood",
      },
      tips: {
        frame: {
          type: "facing",
          xyz: [pair ? radius : 0, tip, 0],
          out: [0, 1, 0],
          along: [1, 0, 0],
        },
        surface: { type: "point" },
        material: "wood",
      },
    },
  };

  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    lowerMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, radius, 0], out: [0, 0, 1], along: [1, 0, 0] },
    },
    ...(pair
      ? {
          closedMount: {
            accepts: "support" as const,
            frame: {
              type: "turns" as const,
              xyz: [diameter, radius, tip] as const,
              turns: [{ axis: "x" as const, degrees: AutoMovieArchetypeMeasure.product([0.5, spread]) }],
            },
          },
        }
      : {}),
  });

  if (!pair) {
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        lower: AutoMovieArchetypePart.use(lowerLeaf),
      },
      joins: {
        lower: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("rig", "lowerMount"),
          AutoMovieArchetypePart.ref("lower", "base"),
        ),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("lower", "grip"),
        tips: AutoMovieArchetypePart.ref("lower", "tips"),
      },
    });
  }

  const back: Measure = AutoMovieArchetypeMeasure.difference(tip, hold);
  const negBack: Measure = AutoMovieArchetypeMeasure.product([-1, back]);
  const negSpread: Measure = AutoMovieArchetypeMeasure.product([-1, spread]);
  const negHold: Measure = AutoMovieArchetypeMeasure.product([-1, hold]);

  const closedFrame = AutoMovieArchetypePart.frame({
    base: {
      accepts: "both",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    pivot: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, negBack], out: [1, 0, 0], along: [0, 1, 0] },
    },
  });

  const openFrame = AutoMovieArchetypePart.frame({
    pivot: {
      accepts: "both",
      frame: { type: "facing", xyz: [0, 0, 0], out: [1, 0, 0], along: [0, 1, 0] },
    },
    upperMount: {
      accepts: "support",
      frame: {
        type: "turns",
        xyz: [0, 0, negHold],
        turns: [
          { axis: "x", degrees: negSpread },
          { axis: "x", degrees: 90 },
        ],
      },
    },
  });

  const upperLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.straight({
      matter: { ...baseMatter, color },
      length,
      radius,
    }),
    sites: {
      index: {
        frame: {
          type: "facing",
          xyz: [
            radius,
            AutoMovieArchetypeMeasure.sum([
              hold,
              AutoMovieArchetypeMeasure.product([0.5, gripLength]),
            ]),
            0,
          ],
          out: [1, 0, 0],
          along: [0, 1, 0],
        },
        surface: {
          type: "rectangle",
          width: AutoMovieArchetypeMeasure.product([0.25, gripLength]),
          depth: diameter,
        },
        material: "wood",
      },
    },
  };

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      lower: AutoMovieArchetypePart.use(lowerLeaf),
      closed: AutoMovieArchetypePart.use(closedFrame),
      open: AutoMovieArchetypePart.use(openFrame),
      upper: AutoMovieArchetypePart.use(upperLeaf),
    },
    joins: {
      lower: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "lowerMount"),
        AutoMovieArchetypePart.ref("lower", "base"),
      ),
      closed: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "closedMount"),
        AutoMovieArchetypePart.ref("closed", "base"),
      ),
      pinch: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("closed", "pivot"),
        AutoMovieArchetypePart.ref("open", "pivot"),
        [0, spread],
      ),
      upper: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("open", "upperMount"),
        AutoMovieArchetypePart.ref("upper", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    controls: { pinch: { joint: "pinch" } },
    sites: {
      grip: AutoMovieArchetypePart.ref("lower", "grip"),
      tips: AutoMovieArchetypePart.ref("lower", "tips"),
      index: AutoMovieArchetypePart.ref("upper", "index"),
    },
  });
}
