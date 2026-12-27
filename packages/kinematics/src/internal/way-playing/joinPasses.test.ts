import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieStagedCurve, IAutoMovieStagingCoursePoints } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";

const [PERIOD, STEP]: readonly [number, number] = [0.5, 0.4];
const EVEN: number = STEP / PERIOD;
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The slopes of a curve at both of its ends, a second. */
const endsOf = (curve: IAutoMovieStagedCurve): readonly (readonly number[])[] => (["right", "left"] as const).map((side) => {
  const [values, slopes] = [new Float64Array(curve.width), new Float64Array(curve.width)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, side === "right" ? curve.times[0]! : curve.times.at(-1)!, side, values, slopes, 0);
  if (curve.width === 3) return [...slopes];
  const own = ([x, y, z, w]: Float64Array): IAutoMovieQuaternion => ({ x: x!, y: y!, z: z!, w: w! });
  const { x, y, z } = AutoMovieGeometryQuaternion.multiply(own(slopes), AutoMovieGeometryQuaternion.inverse(own(values)));
  return [x, y, z].map((one) => 2 * AutoMovieGeometryMath.degrees(one));
});

/** Three passes of a slider that goes one step along z in each of them. */
const slide = (
  points: readonly IAutoMovieStagingCoursePoints.IPoint[],
  by: IAutoMovieRigidTransform | null = { position: { x: 0, y: 0, z: STEP }, rotation: STILL },
  attitude: IAutoMovieStagingCoursePoints["attitude"] = { type: "free" },
) => withTimed({
  ...TRIAL_SETTING, id: "slide", end: atMoment("end"),
  bodies: [placeBody("cart", createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), {}, true)],
  statements: [
    momentAt("start", 0), momentAt("end", 3 * PERIOD),
    {
      type: "cycle", id: "steps", from: atMoment("start"), until: { type: "passes", count: 3 }, period: { least: PERIOD, most: PERIOD },
      ...(by === null ? {} : { shift: { in: TRIAL_WORLD, by } }),
      members: [{ phase: 0, statements: [{
        type: "path", id: "way", pace: { type: "keyed" },
        during: spanOf({ type: "edge", statement: "steps", side: "begin" }, { type: "edge", statement: "steps", side: "end" }),
        course: {
          type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude,
          points: [...points.slice(0, -1), { ...points.at(-1)!, at: { type: "edge", statement: "steps", side: "end" } }],
        },
      }] }],
    },
  ],
}, ({ ways }) => ways.map(({ place, attitude: turned }) => ({ place: endsOf(place), turned: turned && endsOf(turned) })));

const [FROM, TO]: readonly IAutoMovieStagingCoursePoints.IPoint[] = [0, STEP].map((z) => ({ place: { x: 0, y: 0, z } }));

/** The speeds along z at the begin and the end of each pass. */
const speedsOf = (passes: ReturnType<typeof slide>): readonly number[] => passes.flatMap(({ place }) => place.map(([, , z]) => z!));
const expect = (found: readonly number[], wanted: readonly number[]): void =>
  wanted.forEach((value, index) => near(found[index]!, value, 1e-9, `${found.join(" ")} at ${index}`));

describe("The end of a pass and the begin of the next one are one point of the path", (): void => {
  test("a step in each pass goes on at one speed and rests only at the outer ends", (): void => {
    expect(speedsOf(slide([FROM!, TO!])), [0, EVEN, EVEN, EVEN, EVEN, 0]);
  });

  test("a step that also turns keeps its turning, seen from the axes of either pass", (): void => {
    const by: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: STEP }, rotation: turnBy("y", 30) };
    const edge = (side: "begin" | "end") => ({ type: "edge", statement: "steps", side }) as const;
    const passes = slide([FROM!, TO!], by, {
      type: "keyed", keys: [{ at: edge("begin"), rotation: STILL }, { at: edge("end"), rotation: by.rotation }],
    });
    const rates: readonly number[] = passes.flatMap(({ turned }) => turned!.map(([, y]) => y!));
    expect([rates[0]!, rates[5]!], [0, 0]);
    // The spline goes through the four numbers of the attitudes, so over 30 degrees its rate is off by a part of 4e-5.
    for (const rate of rates.slice(1, 5)) near(rate, 30 / PERIOD, 0.01, rates.join(" "));
    for (const next of [1, 2]) {
      expect([rates[2 * next - 1]!], [rates[2 * next]!]);
      const [before, after] = [passes[next - 1]!.place[1]!, passes[next]!.place[0]!];
      const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(by.rotation, { x: after[0]!, y: after[1]!, z: after[2]! });
      expect(before, [x, y, z]);
      assert.ok(Math.sqrt(x * x + z * z) > EVEN / 2);
    }
  });

  test("a corner, a stated rest and a begin at another place stop the way in each pass", (): void => {
    const none: IAutoMovieStagingCoursePoints.IPoint["velocity"] = { x: 0, y: 0, z: 0 };
    for (const passes of [
      slide([FROM!, { ...TO!, corner: true }]), slide([{ ...FROM!, corner: true }, TO!]),
      slide([FROM!, { ...TO!, velocity: none }]), slide([{ ...FROM!, velocity: none }, TO!]), slide([FROM!, TO!], null),
    ]) expect(speedsOf(passes), [0, 0, 0, 0, 0, 0]);
  });

  test("a velocity that one side states is that of both", (): void => {
    const fast: number = 1.5 * EVEN;
    expect(speedsOf(slide([FROM!, { ...TO!, velocity: { x: 0, y: 0, z: fast } }])), [0, fast, fast, fast, fast, fast]);
    expect(speedsOf(slide([{ ...FROM!, velocity: { x: 0, y: 0, z: fast } }, TO!])), [fast, fast, fast, fast, fast, 0]);
  });
});
