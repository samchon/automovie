import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ESCALATOR_BUILD } from "./ESCALATOR_BUILD";
import { ESCALATOR_COLORS } from "./ESCALATOR_COLORS";
import { declareBalustrades } from "./declareBalustrades";
import { escalatorDraw } from "./escalatorDraw";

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
  const rail: Value = { operator: "+", left: side, right: railOffset };
  const across: Value = { operator: "*", left: 2, right: rail };
  // The steps come back below by this much, and hang no deeper than they are long.
  const drop = sum<Dimension>(scaled<Dimension>(2, turn), pitch);
  const handrail = { dimension: "handrail" } as const;

  const rise = { dimension: "rise" } as const;
  const climb = { dimension: "tangentLength" } as const;
  const run = { dimension: "tangentRun" } as const;
  const lift = { dimension: "tangentRise" } as const;
  const climbing = {
    along: { dimension: "lowerAdvance" },
    lift: difference<Dimension>(lower, { dimension: "lowerProjection" }),
  } as const;
  const easing = {
    along: { dimension: "upperAdvance" },
    lift: difference<Dimension>(upper, { dimension: "upperProjection" }),
  } as const;
  const leaving = {
    along: { dimension: "lowerHalfChord" },
    lift: difference<Dimension>(lower, { dimension: "lowerApothem" }),
  } as const;
  const levelling = {
    along: { dimension: "upperHalfChord" },
    lift: difference<Dimension>(upper, { dimension: "upperApothem" }),
  } as const;
  const head = sum<Dimension>(sum<Dimension>(flat, climbing.along), sum<Dimension>(run, easing.along));
  const low = (z: Value, lift: Value = 0): Place => (x, y) => ({
    part: null,
    offset: { x, y: sum(lift, y), z },
  });
  const high = (z: Value, below: Value = 0): Place => (x, y) => ({
    part: null,
    offset: { x, y: sum(difference(rise, below), y), z: sum(head, z) },
  });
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
  const level = { length: difference(flat, scaled<Dimension>(0.5, pitch)) };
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
  const treads: readonly (readonly [AutoMovieArchetypeEscalator.Ground, Anchor, Value, Value])[] = [
    ["lowerRun", low(scaled(0.5, flat))(0, 0), flat, 0],
    ["lowerBend", low(sum(flat, scaled(0.5, climbing.along)), scaled(0.5, climbing.lift))(0, 0), scaled(2, leaving.along), { dimension: "halfIncline" }],
    [
      "incline",
      low(
        sum(flat, sum(climbing.along, scaled(0.5, run))),
        sum(climbing.lift, scaled(0.5, lift)),
      )(0, 0),
      climb,
      incline,
    ],
    ["upperBend", high(scaled(-0.5, easing.along), scaled(0.5, easing.lift))(0, 0), scaled(2, levelling.along), { dimension: "halfIncline" }],
    ["upperRun", high(scaled(0.5, flat))(0, 0), flat, 0],
  ];
  const draw = escalatorDraw(incline, params.speed, pitch, skirt.above);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "escalator",
    name: "escalator",
    draw: {
      ...draw,
      // The part places the two arcs and their tangent by joining frames instead.
      laws: {
        ...draw.laws,
        lowerAdvance: { type: "projection", length: "lowerRadius", angle: "incline", axis: "across" },
        upperAdvance: { type: "projection", length: "upperRadius", angle: "incline", axis: "across" },
        tangentRun: { type: "projection", length: "tangentLength", angle: "incline", axis: "along" },
      },
      seed,
      fixed: {
        rise: params.rise,
        width: params.width,
        handrail: params.handrail,
        mass: params.mass,
        ...(transition === undefined ? {} : {
          incline,
          ...transition,
        }),
      },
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
          type: "extrusion",
          outer: [
            {
              center: { x: 0, y: scaled<Dimension>(0.5, pitch) },
              radii: { x: pitch, y: pitch },
              from: -90,
              to: sum<Dimension>(-90, { dimension: "incline" }),
            },
            { x: plate, y: scaled<Dimension>(0.5, pitch) },
            { x: 0, y: scaled<Dimension>(0.5, pitch) },
          ],
          depth: width,
        },
        color: colors.steps,
      },
      ...sides.flatMap(([name, sign]) =>
        [
          { run: "lowerPit", from: low(scaled<Dimension>(-1, landing)), to: low(0), above: scaled<Dimension>(-1, plate) },
          ...runs.map((row) => ({ ...row, above: skirt.above })),
          {
            run: "upperPit",
            from: high(flat),
            to: high(sum(flat, landing)),
            above: scaled<Dimension>(-1, plate),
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
                [skirt.gap, sum<Dimension>(skirt.gap, skirt.thickness)].flatMap((out) => {
                  const x: Value = scaled(sign, sum(side, out));
                  return [at(x, above), at(x, scaled(-1, drop))];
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
            radius: scaled<Dimension>(0.5, railDiameter),
            from: from(x, handrail),
            to: to(x, handrail),
            color: colors.rails,
          }));
        }),
      ),
    ],
    // A cleat can enter the comb through the thickness of the landing plate.
    fits: [
      ...balustrades.fits,
      {
        parts: ["lowerLanding", "upperLanding", "step"],
        depth: plate,
      },
    ],
    connections: [
      ...landings.connections,
      ...balustrades.connections,
      { parent: { part: null, turn: { x: 90 } }, child: { part: "step" } },
    ],
    repeats: [
      {
        parts: ["step"],
        at: {
          part: null,
          offset: { z: scaled<Dimension>(0.5, pitch) },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        // The way back lies straight below the way up.
        course: {
          type: "path",
          closed: true,
          turns: false,
          pieces: [
            level,
            { radius: lower, turn: scaled<Dimension>(-1, { dimension: "incline" }) },
            { length: climb },
            { radius: upper, turn: incline },
            level,
            { radius: turn, turn: 180 },
            level,
            { radius: upper, turn: scaled<Dimension>(-1, { dimension: "incline" }) },
            { length: climb },
            { radius: lower, turn: incline },
            level,
            { radius: turn, turn: 180 },
          ],
        },
        // Equal steps over the whole way round, by a hair closer than their pitch.
        spacing: { most: pitch },
        travels: { id: "band", by: { of: "run" }, step: "distance" },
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
                  radius: scaled<Dimension>(0.5, railDiameter),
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
          turn: { x: scaled<Dimension>(-1, tilt) },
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

type Dimension = AutoMovieArchetypeEscalator.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

type Place = (x: Value, y: Value) => Anchor;
