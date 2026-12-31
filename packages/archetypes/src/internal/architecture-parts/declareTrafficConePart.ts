import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { gripSite } from "./gripSite";
import { MEASURE } from "../authored-measures/MEASURE";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { circleOutline } from "../device-parts/circleOutline";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { partPort } from "../part-templates/partPort";
import { trafficConeBands } from "../street-fixtures/trafficConeBands";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { STREET_FIXTURE_MODELS } from "../street-fixtures/STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "../street-fixtures/STREET_FIXTURE_UNITS";

type Dimension = AutoMovieArchetypeTrafficCone.Dimension;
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

const MODEL_DEFAULTS: Readonly<Record<AutoMovieArchetypeTrafficCone.Model, Readonly<Partial<Record<Dimension, number>>>>> = {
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
  params: AutoMovieArchetypeTrafficCone.IPartParams = {},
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
            minimum: { operator: "+" as const, left: last.below, right: last.height },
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
      const halfBase: Measure = MEASURE.times(0.5, base);
      const negHalfBase: Measure = MEASURE.times(-0.5, base);
      const taper: Measure = MEASURE.less(height, baseHeight);
      const slope: Measure = MEASURE.over(MEASURE.times(0.5, MEASURE.less(foot, tip)), taper);
      const outerAt = (below: Measure): Measure =>
        MEASURE.plus(MEASURE.times(0.5, tip), MEASURE.times(below, slope));
      const bands = trafficConeBands<string>(taper, statedCollars, colors);
      const mounts: Record<string, IStandingBodies.IMount> = {};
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
            holes: [circleOutline<string>(MEASURE.less(MEASURE.times(0.5, foot), wall))],
            depth: baseHeight,
          },
          at: [0, MEASURE.times(0.5, baseHeight), 0],
          turn: facing("+z", "+x"),
          material: "composite",
          color: colors.base,
          weight: { type: "allocated" },
        },
      };
      bands.forEach(({ from, to, color, enabled }, index) => {
        const yBot: Measure = MEASURE.less(height, to);
        const yTop: Measure = MEASURE.less(height, from);
        const rBot: Measure = outerAt(to);
        const rTop: Measure = outerAt(from);
        const id = `cone-${bands.length - index}`;
        const solid = {
          shape: {
            type: "tube",
            stations: [
              { y: yBot, outer: rBot, inner: MEASURE.less(rBot, wall) },
              { y: yTop, outer: rTop, inner: MEASURE.less(rTop, wall) },
            ],
          },
          material: "composite",
          color,
          weight: { type: "allocated" },
        } as const;
        const drawing = index === 0 ? ROUND_DRESSES.easedRing : undefined;
        if (enabled === undefined) solids[id] = { ...solid, drawing };
        else mounts[id] = {
          body: "body",
          at: [0, 0, 0],
          part: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
            element: { ...solid, roughness: STOCK_ROUGHNESS },
            drawing,
            ports: { base: partPort([0, 0, 0], "base") },
          }), { enabled }),
        };
      });
      return declareStandingBodies({
        base: "body",
        mounts,
        bodies: {
          body: {
            solids,
            sites: {
              top: gripSite(tip, MEASURE.times(0.5, tip), [0, height, 0], facing("+z", "+y")),
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}
