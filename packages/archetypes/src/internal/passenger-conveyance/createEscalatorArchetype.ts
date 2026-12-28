import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ESCALATOR_BANDS } from "./ESCALATOR_BANDS";
import { ESCALATOR_BUILD } from "./ESCALATOR_BUILD";
import { ESCALATOR_COLORS } from "./ESCALATOR_COLORS";
import { ESCALATOR_UNITS } from "./ESCALATOR_UNITS";
import { declareBalustrades } from "./declareBalustrades";
import { inclinesEscalator } from "./inclinesEscalator";

/**
 * Steps that climb a storey between two landings and come back below, with a
 * handrail on a balustrade and a skirt on each side.
 */
export function createEscalatorArchetype(
  params: AutoMovieArchetypeEscalator.IParams,
  seed: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeEscalator.Affordance, Dimension> {
  const { incline, transition, plate, landing, railOffset, railDiameter } = params;
  const { pitch, turn, skirt, balustrade } = {
    ...ESCALATOR_BUILD,
    ...params.build,
  };
  const colors = { ...ESCALATOR_COLORS, ...params.colors };
  const flat = { dimension: "flat" } as const;
  const width = { dimension: "width" } as const;
  const upper = { dimension: "upperRadius" } as const;
  const lower = { dimension: "lowerRadius" } as const;
  const side: Value = { operator: "*", left: 0.5, right: width };
  const otherSide: Value = { operator: "*", left: -0.5, right: width };
  const rail: Value = { operator: "+", left: side, right: railOffset };
  const across: Value = { operator: "*", left: 2, right: rail };
  // The steps come back below by this much, and hang no deeper than they are long.
  const drop: number = 2 * turn + pitch;
  const handrail = { dimension: "handrail" } as const;

  // The ray tangent to both transitions meets the upper centre's height.
  const centre: Anchor = {
    part: null,
    cast: {
      from: {
        part: null,
        offset: { y: lower, z: flat },
        turn: { x: 90 - incline },
        reach: { z: { operator: "+", left: lower, right: upper } },
      },
      stop: {
        plane: {
          part: null,
          offset: {
            y: { operator: "-", left: { dimension: "rise" }, right: upper },
          },
        },
      },
    },
  };
  const low = (z: Value, lift: Value = 0): Place => (x, y) => ({
    part: null,
    offset: { x, y: sum(lift, y), z },
  });
  const high = (z: Value, below: Value = 0): Place => (x, y) => ({
    ...centre,
    offset: { x, y: sum(difference(upper, below), y), z },
  });
  // A share of the climb on the curve from level to the incline.
  const curve = (share: number, radius: Value) => ({
    along: product(sine(share * incline), radius),
    lift: product(difference(1, cosine(share * incline)), radius),
  });
  const [leaving, climbing] = [curve(0.5, lower), curve(1, lower)];
  const [easing, levelling] = [curve(1, upper), curve(0.5, upper)];
  const places: readonly (readonly [run: string, Place])[] = [
    ["lower", low(0)],
    ["lowerCurve", low(flat)],
    ["lowerRise", low(sum(flat, leaving.along), leaving.lift)],
    ["incline", low(sum(flat, climbing.along), climbing.lift)],
    ["upperRise", high(scaled(-1, easing.along), easing.lift)],
    ["upperCurve", high(scaled(-1, levelling.along), levelling.lift)],
    ["upper", high(0)],
    ["end", high(flat)],
  ];
  const runs = places
    .slice(1)
    .map(([, to], i) => ({ run: places[i]![0], from: places[i]![1], to }));
  const landings = declareBoxes<Dimension>(
    (
      [
        ["lowerLanding", low(0), "max"],
        ["upperLanding", high(flat), "min"],
      ] as const
    ).map(([id, at, comb]) => ({
      id,
      size: [across, plate, landing],
      on: at(0, 0),
      by: { y: "max", z: comb },
      color: colors.landings,
    })),
  );
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  // A step touches each comb where it begins to turn down.
  const level = { length: difference(flat, pitch / 2) };
  const climb: Value = {
    operator: "/",
    left: difference(
      { dimension: "rise" },
      product(difference(1, cosine(incline)), sum(lower, upper)),
    ),
    right: sine(incline),
  };
  const rise = { dimension: "rise" } as const;
  // What a transition of radius one takes off the incline's rise, negative.
  const fallen = difference<never>(cosine(incline), 1);
  // Where the steps are level again at the upper floor.
  const head: Value = sum(
    sum(flat, climbing.along),
    sum(product(cosine(incline), climb), easing.along),
  );
  const balustrades = declareBalustrades<Dimension>({
    line: [
      { y: 0, z: 0 },
      { y: 0, z: flat },
      { y: leaving.lift, z: sum(flat, leaving.along) },
      { y: climbing.lift, z: sum(flat, climbing.along) },
      { y: difference(rise, easing.lift), z: difference(head, easing.along) },
      {
        y: difference(rise, levelling.lift),
        z: difference(head, levelling.along),
      },
      { y: rise, z: head },
      { y: rise, z: sum(head, flat) },
    ],
    side,
    rail: railOffset,
    railDiameter,
    handrail,
    skirt,
    balustrade,
    drop,
    landing,
    colors,
    beside: (name) => ({
      rails: runs.map(({ run }) => `${name}${run}Rail`),
      skirts: ["lowerPit", ...runs.map(({ run }) => run), "upperPit"].map(
        (run) => `${name}${run}Skirt`,
      ),
    }),
  });
  // The line through the middles of the treads, in pieces that are straight, each with
  // its middle, its length and its climb in degrees.
  const chord = (radius: Value): Value => product(
    scaled(2, sine(incline / 2)),
    radius,
  );
  const treads: readonly (readonly [AutoMovieArchetypeEscalator.Ground, Anchor, Value, number])[] = [
    ["lowerRun", low(scaled(0.5, flat))(0, 0), flat, 0],
    ["lowerBend", low(sum(flat, scaled(0.5, climbing.along)), scaled(0.5, climbing.lift))(0, 0), chord(lower), incline / 2],
    [
      "incline",
      low(
        sum(flat, sum(climbing.along, product(scaled(0.5, cosine(incline)), climb))),
        sum(climbing.lift, product(scaled(0.5, sine(incline)), climb)),
      )(0, 0),
      climb,
      incline,
    ],
    ["upperBend", high(scaled(-0.5, easing.along), scaled(0.5, easing.lift))(0, 0), chord(upper), incline / 2],
    ["upperRun", high(scaled(0.5, flat))(0, 0), flat, 0],
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "escalator",
    name: "escalator",
    draw: {
      family: "escalator",
      units: ESCALATOR_UNITS,
      seed,
      fixed: {
        rise: params.rise,
        width: params.width,
        handrail: params.handrail,
        mass: params.mass,
        ...(transition === undefined ? {} : {
          incline,
          ...transition,
          flat: transition.level * pitch,
        }),
      },
      bands: {
        ...(transition === undefined ? { rise: ESCALATOR_BANDS.rise } : {}),
        width: ESCALATOR_BANDS.width,
        handrail: ESCALATOR_BANDS.handrail,
      },
      limits: { mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Installed mass" },
        ...(transition === undefined ? {} : {
          rise: authoredLimit<Dimension>("m", "The upper floor lies above the lower one."),
          incline: {
            ...authoredLimit<Dimension>("degrees", "The steps rise from level to less than upright."),
            maximum: 90, open: "both",
          },
          level: countLimit<Dimension>(1, "A level step lies before each comb."),
          flat: authoredLimit<Dimension>("m", "The level steps have a run."),
          upperRadius: authoredLimit<Dimension>("m", "The upper transition is a curve."),
          lowerRadius: authoredLimit<Dimension>("m", "The lower transition is a curve."),
        }),
      },
      constraints: [
        {
          terms: { rise: 1, upperRadius: fallen, lowerRadius: fallen },
          minimum: 0,
          reason: "The two transitions leave an incline between them.",
        },
        {
          terms: { handrail: 1 },
          minimum: skirt.above,
          open: "minimum",
          reason: "The handrail runs above the deck beside the steps.",
        },
      ],
      ...(params.transition === undefined ? {
        choices: {
          incline: { value: String(params.incline), options: inclinesEscalator(params.speed, pitch) },
        },
      } : {}),
    },
    parts: [
      ...landings.parts,
      ...balustrades.parts,
      {
        // One step under the middle of its tread, in the frame of its place on the band,
        // whose +X lies down and whose +Y lies along the model's +X. Its riser is the
        // round on which the edge of the step below comes up to level, so that no gap
        // opens where the band bends.
        id: "step",
        shape: {
          type: "convex",
          points: [otherSide, side].flatMap((y) => [
            ...RISER.map((share) => ({
              x: scaled(pitch, sine(share * incline)),
              y,
              z: scaled(pitch, difference(0.5, cosine(share * incline))),
            })),
            { x: 0, y, z: pitch / 2 },
            { x: plate, y, z: pitch / 2 },
          ]),
        },
        color: colors.steps,
      },
      ...sides.flatMap(([name, sign]) =>
        [
          { run: "lowerPit", from: low(-landing), to: low(0), above: -plate },
          ...runs.map((row) => ({ ...row, above: skirt.above })),
          {
            run: "upperPit",
            from: high(flat),
            to: high(sum(flat, landing)),
            above: -plate,
          },
        ].map(
          ({ run, from, to, above }): IAutoMovieModelDeclaration.INode<
            IAutoMovieModelElement,
            Dimension
          > => ({
            id: `${name}${run}Skirt`,
            shape: {
              type: "convex",
              points: [from, to].flatMap((at) =>
                [skirt.gap, skirt.gap + skirt.thickness].flatMap((out) => {
                  const x: Value = scaled(sign, sum(side, out));
                  return [at(x, above), at(x, -drop)];
                }),
              ),
            },
            color: colors.skirts,
          }),
        ),
      ),
      ...declareBars<Dimension>(
        sides.flatMap(([side, sign]) => {
          const x: Value = { operator: "*", left: sign, right: rail };
          return runs.map(({ run, from, to }) => ({
            id: `${side}${run}Rail`,
            radius: railDiameter / 2,
            from: from(x, handrail),
            to: to(x, handrail),
            color: colors.rails,
          }));
        }),
      ),
    ],
    // The steps turn down through the edges of the landing plates, as cleats through a comb,
    // and follow one another by a hair closer than their pitch.
    fits: [
      ...balustrades.fits,
      {
        parts: ["lowerLanding", "upperLanding", "step"],
        depth: larger(plate, scaled<never>(pitch / (2 * params.rise), pitch)),
      },
    ],
    connections: [
      ...landings.connections,
      ...balustrades.connections,
      { parent: { part: null }, child: { part: "step" } },
    ],
    repeats: [
      {
        parts: ["step"],
        at: {
          part: null,
          offset: { z: pitch / 2 },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        // The way back lies straight below the way up.
        course: {
          type: "path",
          closed: true,
          turns: false,
          pieces: [
            level,
            { radius: lower, turn: -incline },
            { length: climb },
            { radius: upper, turn: incline },
            level,
            { radius: turn, turn: 180 },
            level,
            { radius: upper, turn: -incline },
            { length: climb },
            { radius: lower, turn: incline },
            level,
            { radius: turn, turn: 180 },
          ],
        },
        // Equal steps over the whole way round, by a hair closer than their pitch.
        spacing: { most: pitch },
        travels: { id: "band", by: { of: "run" }, step: pitch },
        sites: [
          {
            id: "step",
            at: {
              part: null,
              facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
            },
            surface: { type: "rectangle", width, depth: pitch },
          },
          // The handrails run at the band's speed (EN 115-1), so the grip above a
          // step keeps its place beside it.
          ...(
            [
              ["leftGrip", rail],
              ["rightGrip", scaled(-1, rail)],
            ] as const
          ).map(
            ([id, y]) =>
              ({
                id,
                at: {
                  part: null,
                  offset: { x: scaled(-1, handrail), y },
                  facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
                },
                surface: {
                  type: "span",
                  length: pitch,
                  radius: railDiameter / 2,
                },
              }) as const,
          ),
        ],
      },
    ],
    sites: touching([
      ...(["lowerLanding", "upperLanding"] as const).map(
        (id) =>
          ({
            id,
            at: { part: id, align: { y: "max" } },
            width,
            depth: landing,
          }) as const,
      ),
      ...sides.map(
        ([side]) =>
          ({
            id: `${side}Handrail`,
            at: {
              part: `${side}lowerRail`,
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            length: flat,
            aperture: railDiameter,
          }) as const,
      ),
      ...treads.map(([id, at, depth, tilt]) => ({
        id,
        at: {
          ...at,
          facing: {
            out: { x: 0, y: cosine(tilt), z: scaled(-1, sine(tilt)) },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        width,
        depth,
      })),
      // Where the middle line of the steps bends, which a way over them follows.
      { id: "lowerCurve", at: low(flat)(0, 0) },
      { id: "inclineFoot", at: low(sum(flat, climbing.along), climbing.lift)(0, 0) },
      { id: "inclineHead", at: high(scaled(-1, easing.along), easing.lift)(0, 0) },
      { id: "upperCurve", at: high(0)(0, 0) },
    ]),
    rig: { channels: [{ id: "run", unit: "m", range: null, rest: 0 }] },
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}

/** The sine of an angle in degrees. */
function sine(degrees: number): IAutoMovieModelDeclaration.IFunction<never> {
  return { function: "sin", of: degrees };
}

/** The cosine of an angle in degrees. */
function cosine(degrees: number): IAutoMovieModelDeclaration.IFunction<never> {
  return { function: "cos", of: degrees };
}

/** A ratio read from an angle times a length. */
function product(
  ratio: IAutoMovieModelDeclaration.IExpression<never>,
  length: Value,
): Value {
  return { operator: "*", left: ratio, right: length };
}

/** Shares of the climb at which the corners of a step's round riser lie. */
const RISER = [0, 0.25, 0.5, 0.75, 1] as const;

type Dimension = AutoMovieArchetypeEscalator.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

type Place = (x: Value, y: Value) => Anchor;
