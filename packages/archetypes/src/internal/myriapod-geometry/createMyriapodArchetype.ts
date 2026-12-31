import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { sum } from "../authored-measures/sum";
import { countLimit } from "../authored-measures/countLimit";
import { scaled } from "../authored-measures/scaled";
import { rodPart } from "../device-parts/rodPart";
import { declareJointedBuild } from "../jointed-legs/declareJointedBuild";
import { MYRIAPOD_BUILD } from "./MYRIAPOD_BUILD";
import { MYRIAPOD_COLORS } from "./MYRIAPOD_COLORS";
import { MYRIAPOD_UNITS } from "./MYRIAPOD_UNITS";

/** A chain of round segments, all but the first ones on a pair of jointed legs. */
export function createMyriapodArchetype(
  params: AutoMovieArchetypeMyriapod.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMyriapod.Affordance,
  AutoMovieArchetypeMyriapod.DrawKey
> {
  const { location, id, build, colors, detail, ...fixed } = params;
  const made = { ...MYRIAPOD_BUILD, ...build };
  const draw: IAutoMovieModelDeclaration<AutoMovieArchetypeMyriapod.Affordance, AutoMovieArchetypeMyriapod.DrawKey>["draw"] = {
    family: "myriapod",
    units: MYRIAPOD_UNITS,
    seed,
    fixed: { ...fixed, segments: made.segments, legless: made.legless },
    limits: {
      ...authoredLimits(MYRIAPOD_UNITS, {
        length: "The body is long.",
        mass: "The animal weighs something.",
      }),
      segments: countLimit<AutoMovieArchetypeMyriapod.DrawKey>(1, "The head belongs to the body.", MOST_COPIES),
      legless: countLimit<AutoMovieArchetypeMyriapod.DrawKey>(0, "Only body segments can lack legs.", made.segments),
    },
  };
  type D = AutoMovieArchetypeMyriapod.DrawKey;
  type Scope = D | IAutoMovieCountedGroup.Index;
  type Body = IAutoMovieModelDeclaration.IGroupBody<D>;
  const count = {
    name: "segments", value: made.segments, least: 1, most: MOST_COPIES, reason: "The head belongs to the body.",
  };
  const segment = { operator: "/", left: { dimension: "length" }, right: made.segments } as const;
  const paint = { ...MYRIAPOD_COLORS, ...colors };
  const { height, radius, bend } = made;
  const feelers = declareJointedBuild<D, string>({
    bodies: [{
      id: "body1", color: "body",
      shape: {
        type: "rod", radius,
        from: [0, height, scaled<never>(-1, radius)],
        to: [0, height, difference<never>(radius, 1)],
      },
    }],
    limbs: [{
      id: "Feeler", paired: true, color: "limbs", points: made.feeler,
      radius: made.feelerRadius, joints: made.feelerJoints,
      bones: made.feeler.length === 2 ? [""] : undefined, foot: false,
    }],
  }, segment, paint);
  // Along a segment, local +Y runs aft and local +Z up.
  const form = AutoMovieArchetypeSketch.loft<AutoMovieArchetypeMyriapod.DrawKey>(
    PLATE_RUN.map(({ at, share }) =>
      AutoMovieArchetypeSketch.section(
        scaled(at, segment),
        PLATE_SECTION.map(({ across, up, corner }) => ({
          point: [
            scaled(scaled<never>(across, scaled(share, made.radius)), segment),
            scaled(scaled<never>(up, scaled(share, made.radius)), segment),
          ] as const,
          ...(corner ? { corner } : {}),
        })),
      ),
    ),
  );
  const share = (x: IAutoMovieModelDeclaration.IExpression<Scope>) => scaled<Scope>(x, segment);
  const start = share(scaled<Scope>(-1, { dimension: "{plate.previous}" }));
  const y = share(height);
  const r = share(radius);
  const plate = (rides: string | null): Body => ({
    parts: [{
      ...rodPart<Scope>(
        "body{plate}", r,
        { y, z: difference<Scope>(start, r) },
        { y, z: difference<Scope>(sum<Scope>(start, r), segment) },
        paint.body, true,
      ),
      roughness: 0.8,
    }],
    ...(detail === "high" ? { drawings: [{ part: "body{plate}", form }] } : {}),
    joints: [{
      id: "segment{plate}", kind: "hinge", rides, carries: ["body{plate}"],
      at: {
        part: null, offset: { x: 0, y, z: start },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      travel: bend, reverse: bend,
    }],
    fits: [{ parts: ["body{plate.previous}", "body{plate}"], depth: share(scaled<never>(2, radius)) }],
    symmetries: { mirror: { values: [{ coordinate: { of: "segment{plate}" }, factor: -1, offset: 0 }] } },
  });
  const legs = (rides: string | null): Body => {
    const row = declareJointedBuild<Scope, string>({
      bodies: [],
      limbs: [{
        id: "Leg{row.number}", paired: true, color: "limbs", points: made.leg,
        radius: made.legRadius, joints: made.legJoints, foot: true,
      }],
    }, segment, paint, {
      station: { z: share(scaled<Scope>(-1, { dimension: "{row}" })), rides },
    });
    const { symmetries, ...rig } = row.rig;
    const mirror = symmetries![0]!;
    return {
      ...row, rig,
      fits: [
        ...row.fits,
        ...["left", "right"].map((side) => ({
          parts: ["body{row.next}", side + "Leg{row.number}Bone1"],
          depth: share(sum<never>(radius, made.legRadius)),
        })),
      ],
      symmetries: { mirror: { parts: mirror.parts, values: mirror.values } },
    };
  };
  // Row numbers start at one even when bare segments precede the first pair.
  // The head has no parent joint. Later pairs ride the corresponding hinge.
  const index = { dimension: "{row}" } as const;
  const behindHead = { operator: ">", left: index, right: 0 } as const;
  const onBody = { operator: ">", left: made.segments, right: index } as const;
  const pair = { name: "pair", value: 1, least: 1, reason: "One pair belongs to a legged row." };
  return {
    type: "model", location, id: id ?? "myriapod", name: "myriapod", draw,
    parts: [], connections: [], physics: null,
    groups: [{
      index: "body", count,
      atFirst: {
        ...feelers,
        ...(detail === "high" ? { drawings: [{ part: "body1", form }] } : {}),
        physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "soft" },
        groups: [
          {
            index: "plate", count, first: 2, extra: -1,
            atFirst: plate(null), afterFirst: plate("segment{plate.previous}"),
          },
          {
            index: "bare", extra: 1,
            count: {
              name: "legless", value: made.legless, least: 0, most: made.segments,
              reason: "Only body segments can lack legs.",
            },
            atFirst: {
              groups: [{
                index: "row", count, first: made.legless,
                each: {
                  groups: [
                    {
                      index: "pair", count: pair,
                      enabled: difference<IAutoMovieCountedGroup.Index>(1, behindHead),
                      atFirst: legs(null),
                    },
                    {
                      index: "pair", count: pair,
                      enabled: scaled<IAutoMovieCountedGroup.Index>(behindHead, onBody),
                      atFirst: legs("segment{row.next}"),
                    },
                  ],
                },
              }],
            },
          },
        ],
      },
    }],
  };
}

/**
 * Across a segment, in shares of its radius: a low back plate over a softer
 * belly, with an edge where they meet above the legs. A design choice.
 */
const PLATE_SECTION: readonly {
  readonly across: number;
  readonly up: number;
  readonly corner?: true;
}[] = [
  { across: 1, up: -0.05, corner: true },
  { across: 0.72, up: 0.52 },
  { across: 0, up: 0.74 },
  { across: -0.72, up: 0.52 },
  { across: -1, up: -0.05, corner: true },
  { across: -0.66, up: -0.72 },
  { across: 0, up: -0.86 },
  { across: 0.66, up: -0.72 },
];

/**
 * Size of that section along a segment, in shares of the segment's length from
 * its middle. The plate narrows to both joints, more to the front. A design choice.
 */
const PLATE_RUN: readonly { readonly at: number; readonly share: number }[] = [
  { at: -0.5, share: 0.6 },
  { at: -0.25, share: 0.93 },
  { at: 0, share: 1 },
  { at: 0.25, share: 0.98 },
  { at: 0.5, share: 0.7 },
];
