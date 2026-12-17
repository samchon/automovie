import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  IHumanArmTrajectoryKnotRates,
} from "./IHumanArmTrajectoryKnotRates";
import { prepareClampHumanArmJoint } from "../kinematics/prepareClampHumanArmJoint";
import { prepareHumanArmTrajectoryLinks } from "../kinematics/prepareHumanArmTrajectoryLinks";
import { prepareEncodeHumanArm } from "../../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmTrajectoryEvaluate } from "../solver/prepareHumanArmTrajectoryEvaluate";
import { prepareHumanArmTrajectoryPlayback } from "./prepareHumanArmTrajectoryPlayback";
import { prepareResolveHumanArmChain } from "../../arm-placement/prepareResolveHumanArmChain";
import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import { motionHumanBody } from "../../test/human/motionHumanBody";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * Two unequal wrist poses carry a chain past a seated partner's head to
 * distinct hold sites. The straight reach has clear keys and a collision
 * between them. Turning the right wrist clears the head without moving either
 * hold site. Play both arms and check the actual geometry and joint ranges.
 */
describe("prepareHumanArmTrajectoryPlayback", () => {
  test("a static arm never consults the clock, an accelerated wrist does", (): void => {
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
      fixture.setup(motionHumanBody("m-average"), "right");
    const rows: number[][] = [fixture.zero(), fixture.zero(), fixture.zero()];
    const rates: IHumanArmTrajectoryKnotRates = {
      velocities: [[fixture.zero(), fixture.zero(), fixture.zero()]],
      accelerations: [[fixture.zero(), fixture.zero(), fixture.zero()]],
    };
    let cuts: number = 0;
    const times: number[] = [0, 1, 2];
    Object.defineProperty(times, 1, { get(): number { ++cuts; return 1; } });
    function prepare(): ReturnType<typeof prepareHumanArmTrajectoryPlayback> {
      return prepareHumanArmTrajectoryPlayback([setup], times, [rows], 0, rates);
    }
    const held: ReturnType<typeof prepare> = prepare();
    const first: ReturnType<typeof held> = held(0);
    assert.equal(cuts, 0);
    rates.accelerations[0]![1]![6] = 64;
    const moving: ReturnType<typeof prepare> = prepare();
    assert.equal(cuts, 1);
    rows[1]![6] = 17;
    rates.accelerations[0]![1]![6] = 0;
    // The unit-span acceleration basis at either midpoint is
    // (1/2)^2 (1 - 1/2)^3 / 2 = 1/64. All values are exact dyadics.
    for (const t of [0, 0.5, 1, 1.5, 2, 2, 1.5, 1, 0.5, 0, -1, 3, 0.5]) {
      const pose: ReturnType<typeof held> = held(t);
      for (const part of ["upper", "lower", "hand"] as const) {
        assert.notEqual(pose[part], first[part]);
        for (const [i, value] of pose[part].entries())
          assert.ok(nclose(value, first[part][i]!, 0));
      }
      assert.ok(nclose(moving(t).hand[0], t === 0.5 || t === 1.5 ? 1 : 0, 0));
    }
    assert.equal(cuts, 1);
  });

  test("holds a shoulder independently of the wrist and keeps interior turns between equal keys", (): void => {
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
      fixture.setup(motionHumanBody("m-average"), "right");
    const rest: number[] = fixture.rest(setup);
    const rates: IHumanArmTrajectoryKnotRates = {
      velocities: [[fixture.zero(), fixture.zero()]],
      accelerations: [[fixture.zero(), fixture.zero()]],
    };
    rates.velocities[0]![0]![6] = 32;
    function prepare(): ReturnType<typeof prepareHumanArmTrajectoryPlayback> {
      return prepareHumanArmTrajectoryPlayback([setup], [0, 1], [[rest, rest]], 0, rates);
    }
    const held: ReturnType<typeof prepare> = prepare();
    const start: ReturnType<typeof held> = held(0);
    rates.velocities[0]![0]![2] = 16;
    const turned: ReturnType<typeof prepare> = prepare();
    // The midpoint hand displacement is 32 times the quintic's 5/32
    // initial-velocity basis. The second path also twists the shoulder.
    for (const t of [1, 0.5, -1, 2, 0, 0.5]) {
      const sample: ReturnType<typeof held> = held(t);
      assert.notEqual(sample.upper, start.upper);
      assert.ok(sample.upper.every((angle: number, i: number): boolean =>
        nclose(angle, start.upper[i]!, AutoMovieCoreRomTolerance)));
      assert.ok(nclose(sample.hand[0], start.hand[0] + (t === 0.5 ? 5 : 0), AutoMovieCoreRomTolerance));
      const moved: ReturnType<typeof turned> = turned(t);
      assert.equal(moved.upper.some((angle: number, i: number): boolean =>
        Math.abs(angle - start.upper[i]!) > AutoMovieCoreRomTolerance), t === 0.5);
    }
  });

  test("plays a two-arm chain past a seated head to distinct holds within the joint ranges", () => {
    const body = motionHumanBody("m-average");
    const setups = [fixture.setup(body, "right"), fixture.setup(body, "left")];
    const clock = [0, 1, 2, 3, 4];
    const hold = 3;
    const crossing = 1.5;
    const lever = 1 / 8;
    const handRadius = 1 / 128;
    const headRadius = 1 / 32;
    const wristAngles = [30, 10];
    const rotation = AutoMovieCoreQuaternion.identity();
    const rounding = 128 * Number.EPSILON;
    const bases = setups.map((setup) => setup.basis(setup.bones.hand, "chain"));
    const { flexion, abduction } = bases[0]!;
    const perpendicular = AutoMovieCoreVector3.cross(flexion, abduction);
    const localCorners = bases.map((axes) =>
      AutoMovieCoreVector3.scale(axes.abduction, -lever),
    );

    // The base travels along the wrist's flexion axis, then stops with zero
    // velocity and acceleration. Both wrists settle at the chain's hold sites.
    function wrist(arm: number, seconds: number): IAutoMovieVector3 {
      const u = Math.min(1, Math.max(0, seconds - 2));
      const travel =
        seconds <= 2
          ? (seconds - crossing) / 4
          : 1 / 8 + (u - u ** 3 + u ** 4 / 2) / 4;
      return AutoMovieCoreVector3.addScaled(
        AutoMovieCoreVector3.addScaled(
          { x: 0, y: 1.5, z: 0 },
          perpendicular,
          (arm * 2 - 1) / 4,
        ),
        flexion,
        travel,
      );
    }

    const angle = (wristAngles[0]! * Math.PI) / 180;
    const centre = AutoMovieCoreVector3.addScaled(
      AutoMovieCoreVector3.addScaled(
        wrist(0, crossing),
        abduction,
        -lever * Math.cos(angle),
      ),
      perpendicular,
      -lever * Math.sin(angle),
    );
    const head: IAutoMovieMotionHumanArmGeometry.IShape = {
      bone: "partner:head",
      part: body.tangle.parts.length,
      pose: { position: centre, rotation },
      shape: fixture.sphere(headRadius),
      centre,
      radius: headRadius,
    };
    const frames = setups.map((setup, arm) => {
      const base = fixture.frame(setup, 0, [0]);
      const corner = localCorners[arm]!;
      const handSphere = fixture.sphere(handRadius);
      return (seconds: number): IAutoMovieMotionHumanArmGeometry.IFrame => ({
        ...base,
        parent: {
          ...base.parent,
          position: AutoMovieCoreVector3.add(
            base.parent.position,
            wrist(arm, seconds),
          ),
        },
        reach: { ...base.reach, hand: lever + handRadius },
        bounds: { ...base.bounds, hand: { centre: corner, radius: handRadius } },
        surface: [{ ...base.surface[0]!, point: corner }],
        colliders: [
          {
            owner: "hand",
            bone: setup.bones.hand,
            part: base.surface[0]!.segment,
            pose: { position: fixture.point(0), rotation },
            shapes: [
              {
                ...handSphere,
                transform: { ...handSphere.transform, position: corner },
              },
            ],
          },
        ],
        shapes: [head],
      });
    });
    const sites = setups.map(
      (_, arm): IHumanArmTrajectoryModelSite => ({
        point: wrist(arm, hold),
        contact: fixture.point(0),
        disc: 0,
        touch: true,
      }),
    );
    const context: IHumanArmTrajectoryModelContext = {
      ...fixture.context(
        setups,
        frames.map((frame) => clock.map(frame)),
        clock,
        false,
      ),
      sites: sites.map((site) => clock.map((t) => (t >= hold ? site : undefined))),
    };
    // The straight arm at rest with only its wrist flexed (coordinate 6, the
    // hand's clinical flexion).
    const row = (arm: number, flex: number): number[] => {
      const coordinates: number[] = fixture.rest(setups[arm]!);
      coordinates[6] = flex;
      return coordinates;
    };
    const straight = wristAngles.map((flex, arm) => clock.map(() => row(arm, flex)));
    const detour = [
      clock.map((t) => row(0, t === 1 || t === 2 ? 60 : wristAngles[0]!)),
      straight[1]!,
    ];
    const rates: IHumanArmTrajectoryKnotRates = {
      velocities: setups.map(() => clock.map(fixture.zero)),
      accelerations: setups.map(() => clock.map(fixture.zero)),
    };
    const place = setups.map(prepareResolveHumanArmChain);
    const encode = setups.map(prepareEncodeHumanArm);
    function play(
      rows: number[][][],
    ): IAutoMovieMotionHumanArmTrajectory.Trajectory[] {
      return setups.map((_, arm) =>
        prepareHumanArmTrajectoryPlayback(setups, clock, rows, arm, rates),
      );
    }
    function handCentre(
      placed: Pick<IAutoMovieMotionHumanArmGeometry.IPlaced, "wrist" | "hand">,
      arm: number,
    ): IAutoMovieVector3 {
      return AutoMovieCoreVector3.add(
        placed.wrist,
        AutoMovieCoreQuaternion.rotateVector(placed.hand, localCorners[arm]!),
      );
    }

    const laid = play(straight);
    function laidDistance(t: number): number {
      return AutoMovieCoreVector3.distance(
        centre,
        handCentre(place[0]!(frames[0]!(t))(encode[0]!(laid[0]!(t))), 0),
      );
    }
    assert.ok(nclose(laidDistance(1), 1 / 8, rounding) &&
        nclose(laidDistance(2), 1 / 8, rounding), "the straight right hand is 125 mm from the head centre at both keys");
    assert.ok(nclose(laidDistance(crossing), 0, rounding), "between the clear keys the right hand passes through the head centre");
    // The opening participates in the sweep, the ending in both pair
    // readers, and each interior waypoint in all three checks.
    type ReadLinks = ReturnType<typeof prepareHumanArmTrajectoryLinks>;
    const visits: number[][] = setups.map((): number[] => clock.map((): number => 0));
    const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
      prepareHumanArmTrajectoryEvaluate({
        ...context,
        linksOf(a: number, frame: IAutoMovieMotionHumanArmGeometry.IFrame): ReadLinks {
          const k: number = context.frames[a]!.indexOf(frame);
          const read: ReadLinks = prepareHumanArmTrajectoryLinks(context, a, k);
          return (...args: Parameters<ReadLinks>): ReturnType<ReadLinks> => {
            visits[a]![k] = visits[a]![k]! + 1;
            return read(...args);
          };
        },
      });
    const refused: ReturnType<typeof evaluate> = evaluate(straight);
    assert.deepEqual(visits, [[1, 1, 1, 1, 1], [1, 1, 1, 1, 1]]);
    assert.deepStrictEqual({
        term: refused.worst.term,
        edge: refused.swept[0]![1]!.map((hit) => [hit.from, hit.other]),
      }, { term: "swept", edge: [[1, 2]] }, "the checker rejects the intervening head sweep");
    assert.deepStrictEqual(evaluate(detour).failing.some(Boolean), false, "the detour admits both arms");
    assert.deepEqual(visits, [[2, 2, 2, 2, 2], [2, 2, 2, 2, 2]]);

    const repaired = play(detour);
    const clamp = setups.map((setup) => ({
      lower: prepareClampHumanArmJoint(setup, setup.bones.lower),
      hand: prepareClampHumanArmJoint(setup, setup.bones.hand),
    }));
    let rangeError = 0;
    let contactError = 0;
    let headClearance = Infinity;
    let handClearance = Infinity;
    for (let sample = 0; sample <= 800; ++sample) {
      const t = sample / 200;
      const hands = repaired.map((read, arm) => {
        const pose = read(t);
        for (const name of ["lower", "hand"] as const)
          rangeError = Math.max(
            rangeError,
            ...clamp[arm]![name](pose[name]).map((angle, axis) =>
              Math.abs(angle - pose[name][axis]!),
            ),
          );
        const placed = place[arm]!(frames[arm]!(t))(encode[arm]!(pose));
        if (t >= hold)
          contactError = Math.max(
            contactError,
            AutoMovieCoreVector3.distance(placed.wrist, sites[arm]!.point),
          );
        const point = handCentre(placed, arm);
        headClearance = Math.min(
          headClearance,
          AutoMovieCoreVector3.distance(point, centre) - headRadius - handRadius,
        );
        return point;
      });
      handClearance = Math.min(
        handClearance,
        AutoMovieCoreVector3.distance(hands[0]!, hands[1]!) - 2 * handRadius,
      );
    }
    assert.ok(rangeError <= AutoMovieCoreRomTolerance, "the played forearms and wrists stay within their ranges");
    assert.ok(contactError <= rounding, "both wrists keep exact contact throughout the hold");
    assert.ok(headClearance > 0, "both hands clear the head throughout the sweep");
    assert.ok(handClearance > 0, "the hands clear one another");

    // These one-sided stencils are exact for a quintic. The allowance bounds
    // cancellation by summing at most 640 times 60 degrees of roundoff.
    const h = 1 / 16;
    const derivativeRounding = (640 * 60 * rounding) / (12 * h * h);
    for (const t of clock.slice(1, -1))
      for (const sign of [-1, 1]) {
        const angleAt = (i: number): number =>
          repaired[0]!(t + sign * i * h).hand[0];
        const velocity =
          [-137, 300, -300, 200, -75, 12].reduce(
            (sum, weight, i) => sum + weight * angleAt(i),
            0,
          ) /
          (60 * sign * h);
        const acceleration =
          [45, -154, 214, -156, 61, -10].reduce(
            (sum, weight, i) => sum + weight * angleAt(i),
            0,
          ) /
          (12 * h * h);
        assert.ok(nclose(velocity, 0, derivativeRounding) &&
            nclose(acceleration, 0, derivativeRounding), `the detour is C2 on side ${sign} of knot ${t}`);
      }
  });
});
