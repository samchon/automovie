import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { limitWithin } from "../authored-measures/limitWithin";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { touching } from "../contact-surfaces/touching";
import { roundSection } from "../container-geometry/roundSection";
import { placeAt } from "../device-parts/placeAt";
import { LIGHT_BANDS } from "./LIGHT_BANDS";
import { LIGHT_COLORS } from "./LIGHT_COLORS";
import { LIGHT_UNITS } from "./LIGHT_UNITS";
import { STANDING_LAMP_FORMS } from "./STANDING_LAMP_FORMS";
import { shadeWall } from "./shadeWall";

/**
 * A round base plate, a stem up to the lampholder and a hollow shade round it,
 * open above and below, which wires at the stem's top carry.
 */
export function createStandingLampArchetype(
  { detail, ...params }: AutoMovieArchetypeStandingLamp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStandingLamp.Affordance,
  Dimension
> {
  const colors: Readonly<
    Record<AutoMovieArchetypeStandingLamp.Colored, string>
  > = { ...LIGHT_COLORS.standing, ...params.colors };
  const { name }: AutoMovieArchetypeStandingLamp.IForm =
    params.form ?? STANDING_LAMP_FORMS[params.kind];
  const published: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    params.form === undefined ? LIGHT_BANDS[params.kind] : {};
  const stem: Bind = quantity("stem");
  const shade: Bind = scaled(0.5, quantity("shade"));
  const hem: Bind = difference(quantity("overall"), quantity("height"));
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeStandingLamp.Affordance, Dimension> = {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name,
    draw: {
      family: "light",
      units: LIGHT_UNITS,
      seed,
      fixed: { ...params, spoke: params.spoke ?? SPOKE },
      limits: {
        // What no maker gives, the author does.
        ...Object.fromEntries(
          SIZES.filter((size) => published[size] === undefined).map((size) => [
            size,
            authoredLimit<Dimension>(LIGHT_UNITS[size], `The lamp has a ${size}.`),
          ]),
        ),
        spoke: limitWithin(
          "m",
          "post",
          "The shade's wires are thinner than the stem.",
        ),
      },
      constraints: ROWS,
      choices: {
        ...(params.form === undefined
          ? {
              size: specimenChoice<Dimension>(params.size, published, LIGHT_UNITS),
            }
          : {}),
        parts: foreignSizes<Dimension>(LIGHT_UNITS, [...SIZES, "spoke"]),
      },
    },
    parts: [
      {
        id: "base",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("base")),
          from: { part: null },
          to: { part: null, offset: { y: quantity("plate") } },
        },
        color: colors.metal,
        roughness: 0.8,
      },
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("post")),
          from: { part: "base", align: { y: "max" } },
          to: { part: null, offset: { y: stem } },
        },
        color: colors.metal,
        roughness: 0.8,
      },
      {
        id: "spoke",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("spoke")),
          from: { part: null, offset: { y: stem } },
          to: {
            part: null,
            offset: { y: stem, z: difference(shade, quantity("wall")) },
          },
        },
        color: colors.metal,
        roughness: 0.8,
      },
      {
        id: "shade",
        shape: shadeWall<Dimension>(
          shade,
          shade,
          quantity("height"),
          quantity("wall"),
        ),
        color: colors.shade,
        roughness: 0.8,
        mass: quantity("shadeMass"),
      },
    ],
    repeats: [
      {
        parts: ["spoke"],
        course: { type: "circle" },
        count: params.spokes ?? SPOKES,
      },
    ],
    // The spokes start in the stem's axis and end on the round shade.
    fits: [{ parts: ["stem", "spoke", "shade"], depth: scaled(0.5, quantity("spoke")) }],
    connections: [placeAt("shade", { y: hem }, { y: "min" })],
    sites: touching([
      {
        // The free stem between the base plate and the shade.
        id: "grip",
        symmetry: "round",
        at: {
          part: "base",
          align: { y: "max" },
          spread: {
            to: { part: "shade", align: { y: "min" } },
            space: "between",
            index: 1,
            count: 3,
          },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: quantity("post"),
        length: {
          between: [
            { part: "base", align: { y: "max" } },
            { part: "shade", align: { y: "min" } },
          ],
        },
      },
      {
        id: "light",
        at: { part: "stem", align: { y: "max" } },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
  if (detail !== "high") return model;
  const plate = quantity<Dimension>("plate");
  const radius = scaled(0.5, quantity<Dimension>("base"));
  const post = scaled(0.5, quantity<Dimension>("post"));
  // The upper shoulder ends in a collar wide enough to carry the stem.
  const shoulder = difference(radius, post);
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [
      {
        part: "base",
        form: AutoMovieArchetypeSketch.loft([
          roundSection(scaled(-0.5, plate), radius),
          roundSection(
            scaled(-0.2, plate),
            difference(radius, scaled(0.08, shoulder)),
          ),
          roundSection(
            scaled(0.25, plate),
            difference(radius, scaled(0.65, shoulder)),
          ),
          roundSection(
            scaled(0.5, plate),
            difference(radius, scaled(0.8, shoulder)),
          ),
        ]),
      },
    ],
  });
}
type Dimension = AutoMovieArchetypeStandingLamp.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** What a lamp's maker or its author gives. */
const SIZES = [
  "overall",
  "stem",
  "base",
  "height",
  "shade",
  "wall",
  "plate",
  "post",
  "shadeMass",
  "mass",
] as const;

/** Rows that divide a lamp's height, its shade's width and its mass. */
const ROWS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { overall: 1, stem: -1 },
    minimum: 0,
    reason: "The stem ends below the shade's upper rim.",
  },
  {
    terms: { stem: 1, overall: -1, height: 1 },
    minimum: 0,
    reason: "The stem reaches into the shade, which its spokes carry.",
  },
  {
    terms: { overall: 1, height: -1, plate: -1 },
    minimum: 0,
    reason: "The shade hangs above the base plate.",
  },
  {
    terms: { shade: 1, wall: -2, post: -1 },
    minimum: 0,
    reason: "The stem stands inside the hollow shade.",
  },
  {
    terms: { base: 1, post: -1 },
    minimum: 0,
    reason: "The stem stands on the base plate.",
  },
  {
    terms: { mass: 1, shadeMass: -1 },
    minimum: 0,
    reason: "The shade is a part of the lamp's mass.",
  },
];

/** Estimated diameter of the shade's wires where the author states none, metres. */
const SPOKE: number = 0.003;

/** Estimated number of those wires where the author states none. */
const SPOKES: number = 3;
