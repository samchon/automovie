import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnevenBars } from "../../../../templates/gym/AutoMovieArchetypeUnevenBars";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { roundRod } from "../part-templates/roundRod";
import { saggingSpan } from "../part-templates/saggingSpan";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { SUSPENDED_COLORS } from "../suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../suspended-apparatus/SUSPENDED_DRESSES";
import { UNEVEN_BARS_BANDS } from "../suspended-apparatus/UNEVEN_BARS_BANDS";
import { UNEVEN_BARS_REFERENCE } from "../suspended-apparatus/UNEVEN_BARS_REFERENCE";
import { UNEVEN_BARS_UNITS } from "../suspended-apparatus/UNEVEN_BARS_UNITS";

type Measure = IStandingBodies.Measure;
type Dimension = AutoMovieArchetypeUnevenBars.Dimension | "slant" | "step" | "apart";

/**
 * A low rail behind a high one, both along `X`, the origin on the floor midway between them.
 *
 * The inner diagonal says how far they stand apart. A foot plate at either end carries a post
 * of each rail, which ends in the axis of its rail, and a taut cable holds the head of each
 * post to an anchor in the floor.
 */
export function declareUnevenBarsPart(
  input: AutoMovieArchetypeUnevenBars.IPartParams = {},
): IAutoMoviePartAssembly {
  const rule = (
    dimension: "length" | "diameter" | "lowHeight" | "highHeight" | "diagonal" | "sag",
  ): Measure => bandMiddle(UNEVEN_BARS_BANDS[dimension]!);
  const {
    length = rule("length"),
    diameter = rule("diameter"),
    lowHeight = rule("lowHeight"),
    highHeight = rule("highHeight"),
    diagonal = rule("diagonal"),
    sag = rule("sag"),
    between,
    post,
    foot,
    footWidth,
    overhang,
    guySpan,
    guyDepth,
    guyDiameter,
    massKg = 110,
    material = "composite",
  } = { ...UNEVEN_BARS_REFERENCE, ...input };
  // The diagonal spans the clear space, and both heights measure the upper edges.
  const units = { ...UNEVEN_BARS_UNITS, slant: "m", step: "m", apart: "m" } as const;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "unevenBars",
    units,
    unseeded: "midpoint",
    laws: {
      slant: { operator: "+", left: { dimension: "diagonal" }, right: { dimension: "diameter" } },
      step: { operator: "-", left: { dimension: "highHeight" }, right: { dimension: "lowHeight" } },
      apart: { type: "offset", distance: "slant", perpendicular: "step", sense: "positive" },
    },
  };
  const sizes: Readonly<Partial<Record<Dimension, Measure>>> = {
    length, diameter, lowHeight, highHeight, diagonal, between, post, foot, footWidth,
    overhang, guySpan, guyDepth, guyDiameter, mass: massKg,
    ...(sag === false ? {} : { sag }),
  };
  const names = Object.keys(units) as Dimension[];
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  for (const name of names) {
    const value: Measure | undefined = sizes[name];
    if (value !== undefined) bindings[name] = value;
  }
  const size: Readonly<Record<Dimension, Measure>> = {
    length: { dimension: "length" },
    diameter: { dimension: "diameter" },
    lowHeight: { dimension: "lowHeight" },
    highHeight: { dimension: "highHeight" },
    diagonal: { dimension: "diagonal" },
    between: { dimension: "between" },
    post: { dimension: "post" },
    foot: { dimension: "foot" },
    footWidth: { dimension: "footWidth" },
    overhang: { dimension: "overhang" },
    guySpan: { dimension: "guySpan" },
    guyDepth: { dimension: "guyDepth" },
    guyDiameter: { dimension: "guyDiameter" },
    sag: { dimension: "sag" },
    mass: { dimension: "mass" },
    slant: { dimension: "slant" },
    step: { dimension: "step" },
    apart: { dimension: "apart" },
  };
  const built: IAutoMoviePartAssembly = build(size, sag !== false, material, input.colors);
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(built, { draw, bindings }) },
    joins: {},
    ...forwarded("drawn", built),
  });
}

function build(
  size: Readonly<Record<Dimension, Measure>>,
  flexible: boolean,
  material: string,
  paint: AutoMovieArchetypeUnevenBars.IPartParams["colors"],
): IAutoMoviePartAssembly {
  const {
    length, diameter, lowHeight, highHeight, between, post, foot, footWidth,
    overhang, guySpan, guyDepth, guyDiameter, mass, apart,
  } = size;
  const colors = { ...SUSPENDED_COLORS.unevenBars, ...paint };
  const radius: Measure = MEASURE.times(0.5, diameter);
  const steel = { material: "steel", weight: { type: "allocated" } } as const;
  const dress = (piece: string) => dressOf(SUSPENDED_DRESSES.unevenBars, piece);
  const bars = (
    [["lowBar", lowHeight, -1], ["highBar", highHeight, 1]] as const
  ).map(([name, top, ahead]) => {
    const axis: Measure = MEASURE.less(top, radius);
    const z: Measure = MEASURE.times(MEASURE.times(0.5, ahead), apart);
    const span = saggingSpan({
      name,
      on: "frame",
      middle: [0, axis, z],
      along: "x",
      length: between,
      overhang: MEASURE.times(0.5, MEASURE.less(length, between)),
      sag: flexible ? size.sag : undefined,
      rod: (reach) => ({
        material,
        color: colors.bars,
        weight: { type: "allocated" },
        shape: roundRod(reach, radius),
      }),
      sites: {
        [name]: {
          at: [0, axis, z],
          surface: { type: "span", length, radius },
          holds: { turnX: { type: "open" } },
        },
      },
    });
    return { name, axis, z, ahead, span };
  });
  const solids: Record<string, IStandingBodies.Solid> = {};
  for (const [end, old, side] of [["Left", "left", 1], ["Right", "right", -1]] as const) {
    const x: Measure = MEASURE.times(MEASURE.times(0.5, side), between);
    solids[`${old}Foot`] = {
      ...steel,
      color: colors.feet,
      shape: {
        type: "box",
        width: footWidth,
        height: foot,
        depth: MEASURE.plus(apart, MEASURE.times(2, overhang)),
      },
      at: [x, MEASURE.times(0.5, foot), 0],
      drawing: dress(`foot-${old}`),
    };
    for (const { name, axis, z, ahead } of bars) {
      solids[`${name}${end}Post`] = {
        ...steel,
        color: colors.posts,
        shape: roundRod(MEASURE.less(axis, foot), MEASURE.times(0.5, post)),
        at: [x, foot, z],
        drawing: dress(`${name}-post-${old}`),
      };
      const guy: Measure = MEASURE.times(0.5, guyDiameter);
      solids[`${name}${end}Guy`] = {
        ...steel,
        color: colors.guys,
        ...strutBetween(
          [MEASURE.times(MEASURE.times(0.5, side), guySpan), guy, MEASURE.times(MEASURE.times(0.5, ahead), guyDepth)],
          [x, axis, z],
          guy,
        ),
      };
    }
  }
  const assembly = declareStandingBodies({
    base: "frame",
    bodies: {
      frame: {
        solids: Object.assign(solids, ...bars.map(({ span }) => span.body.solids)),
        sites: Object.assign({}, ...bars.map(({ span }) => span.body.sites)),
      },
      ...Object.assign({}, ...bars.map(({ span }) => span.bodies)),
    },
    joints: Object.assign({}, ...bars.map(({ span }) => span.joints)),
    totalKg: mass,
  });
  const bends = bars.flatMap(({ span }) => span.bends);
  return bends.length ? { ...assembly, bends } : assembly;
}
