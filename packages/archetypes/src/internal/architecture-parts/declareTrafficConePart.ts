import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrafficCone as TrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { circleOutline } from "../device-parts/circleOutline";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { STREET_FIXTURE_MODELS } from "../street-fixtures/STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "../street-fixtures/STREET_FIXTURE_UNITS";

type Dimension = TrafficCone.Dimension;
type Measure = IStandingBodies.Measure;

const UNITS = {
  base: STREET_FIXTURE_UNITS.base,
  baseHeight: STREET_FIXTURE_UNITS.baseHeight,
  foot: STREET_FIXTURE_UNITS.foot,
  height: STREET_FIXTURE_UNITS.height,
  mass: STREET_FIXTURE_UNITS.mass,
  tip: STREET_FIXTURE_UNITS.tip,
  wall: STREET_FIXTURE_UNITS.wall,
} as const;

const WALL: number = 0.004;

const MODEL_DEFAULTS: Readonly<Record<TrafficCone.Model, Readonly<Partial<Record<Dimension, number>>>>> = {
  "cone 18 in": {
    ...STREET_FIXTURE_MODELS.trafficCone["cone 18 in"].figures,
    baseHeight: 0.025,
    base: 0.27,
    foot: 0.19,
    tip: 0.05,
    mass: 1.4,
  },
  "cone 28 in": {
    ...STREET_FIXTURE_MODELS.trafficCone["cone 28 in"].figures,
    baseHeight: 0.025,
  },
};

/** Declare a hollow traffic cone on its square foot plate as a reusable part. */
export function declareTrafficConePart(
  params: TrafficCone.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    model = "cone 28 in",
    source = "published",
    collars: statedCollars,
    colors: chosen,
    ...stated
  } = params;
  const colors = { ...STREET_COLORS.trafficCone, ...chosen };
  const defaults: Readonly<Partial<Record<Dimension, number>>> =
    source === "specimen" ? { wall: WALL } : { wall: WALL, ...MODEL_DEFAULTS[model] };
  const lengthLimit: IAutoMovieModelLimit<Dimension> = authoredLimit(
    "m",
    "The traffic cone has this length.",
  );
  const last = statedCollars?.at(-1);
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [
    {
      terms: { tip: 0.5, wall: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The cone stays open inside up to its tip.",
    },
    ...(last === undefined
      ? []
      : [
          {
            terms: { height: 1, baseHeight: -1 },
            minimum: last.below + last.height,
            reason: "The collars lie on the cone.",
          },
        ]),
  ];
  return declareDrawnPart<Dimension>(
    {
      family: "trafficCone",
      units: UNITS,
      limits: {
        base: lengthLimit,
        baseHeight: { ...lengthLimit, maximum: "height", open: "both" },
        foot: { ...lengthLimit, maximum: "base" },
        height: lengthLimit,
        mass: authoredLimit("kg", "Weigh the traffic cone in kilograms."),
        tip: { ...lengthLimit, maximum: "foot", open: "both" },
        wall: lengthLimit,
      },
      constraints,
    },
    sized<Dimension>(defaults, stated),
    ({ height, base, baseHeight, foot, tip, wall, mass }) => {
      const halfBase: Measure = M.times(0.5, base);
      const negHalfBase: Measure = M.times(-0.5, base);
      const taper: Measure = M.less(height, baseHeight);
      const slope: Measure = M.over(M.times(0.5, M.less(foot, tip)), taper);
      const outerAt = (below: Measure): Measure =>
        M.plus(M.times(0.5, tip), M.times(below, slope));
      const collars: readonly (readonly [Measure, Measure])[] =
        statedCollars?.map(({ below, height: high }) => [below, below + high] as const) ?? [
          [M.times(1 / 3, taper), M.times(2 / 3, taper)],
        ];
      const bands: { from: Measure; to: Measure; color: string }[] = [];
      let reached: Measure = 0;
      for (const [from, to] of collars) {
        if (from !== reached) bands.push({ from: reached, to: from, color: colors.cone });
        bands.push({ from, to, color: colors.collar });
        reached = to;
      }
      bands.push({ from: reached, to: taper, color: colors.cone });
      const solids: Record<string, IStandingBodies.Solid> = {
        base: {
          shape: {
            type: "extrusion",
            outer: [
              { x: negHalfBase, y: negHalfBase },
              { x: halfBase, y: negHalfBase },
              { x: halfBase, y: halfBase },
              { x: negHalfBase, y: halfBase },
            ],
            holes: [circleOutline<string>(M.less(M.times(0.5, foot), wall))],
            depth: baseHeight,
          },
          at: [0, M.times(0.5, baseHeight), 0],
          turn: facing("+z", "+x"),
          material: "composite",
          color: colors.base,
          weight: { type: "allocated" },
        },
      };
      bands.forEach(({ from, to, color }, index) => {
        const yBot: Measure = M.less(height, to);
        const yTop: Measure = M.less(height, from);
        const rBot: Measure = outerAt(to);
        const rTop: Measure = outerAt(from);
        solids[`cone-${bands.length - index}`] = {
          shape: {
            type: "tube",
            stations: [
              { y: yBot, outer: rBot, inner: M.less(rBot, wall) },
              { y: yTop, outer: rTop, inner: M.less(rTop, wall) },
            ],
          },
          material: "composite",
          color,
          weight: { type: "allocated" },
          ...(index === 0 ? { drawing: ROUND_DRESSES.easedRing } : {}),
        };
      });
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids,
            sites: {
              top: {
                at: [0, height, 0],
                turn: facing("+z", "+y"),
                surface: { type: "span", length: tip, radius: M.times(0.5, tip) },
                width: tip,
                holds: { turnX: { type: "open" } },
              },
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}
