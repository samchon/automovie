import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { keepRests } from "../contact-resting/keepRests";
import { listRests } from "../contact-resting/listRests";
import { frameMotion } from "../frame-moving/frameMotion";
import { turnSite } from "../frame-moving/turnSite";
import { groundMovement } from "../root-carrying/groundMovement";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { settleTurns } from "./settleTurns";

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

const stands = (id: string, from: string, to: string, hold?: IAutoMovieDirections): IAutoMovieStagingStatement =>
  meetAt(id, spanOf(atMoment(from), atMoment(to)), onBody("cart", "top"), onBody("crate", "under"), hold === undefined ? {} : { hold });

/** The crate begins turned about the vertical and fits on the cart at `count` turns. */
const drive = (degrees: number, count: number, statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => {
  const staging: IAutoMovieStaging = createDrive(statements);
  return {
    ...staging,
    bodies: staging.bodies.map((body) => {
      if (body.id !== "crate" || !("links" in body.rig)) return body;
      return {
        ...body,
        rig: { ...body.rig, sites: body.rig.sites!.map((site) => ({ ...site, turns: { about: { x: 0, y: 1, z: 0 }, count } })) },
        start: { ...body.start!, place: { ...body.start!.place, rotation: turnBy("y", degrees) } },
      };
    }),
  };
};

/** The number of the first statement that a case adds. */
const FIRST: number = 4;

const frameOf = ({ timed }: Pick<IWorld, "timed">, number: number): IAutoMovieResolvedFrame => timed.staging.statements[number]!.frames[1]!;

/** Degrees between the attitude of the crate at a second and a turn about the vertical. */
const offAt = ({ timed, movement }: { timed: ITimed; movement: Pick<IWorld["movement"], "pieces"> }, second: number, degrees: number): number => {
  const [crate] = valueOf(frameMotion(timed, movement.pieces, [{
    type: "fixed", body: 1, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }], second, "right"));
  const a: IAutoMovieQuaternion = crate!.at.rotation;
  const b: IAutoMovieQuaternion = turnBy("y", degrees);
  return (360 / Math.PI) * AutoMovieGeometryMath.acos(Math.min(1, Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w)));
};

/** The selected hold before continuity preserves any offset at a missed meeting. */
const chosen = ({ timed }: IWorld, degrees: number): number =>
  offAt({ timed, movement: valueOf(layBase(timed)) }, 3, degrees);

const play = <Value>(staging: IAutoMovieStaging, work: (world: IWorld, timed: ITimed) => Value): Value =>
  withTimed(staging, (timed) => work(valueOf(groundMovement(timed)), timed));

const { angle } = TRIAL_SETTING.tolerance;

describe("A site that fits at several turns", (): void => {
  test.each([12, 24])("%i coaxial choices use the first matching relative turn", (count) => {
    const staging = drive(90, count, [stands("stands", "half", "end")]);
    const at = { position: { x: 0, y: 0.2, z: 2 }, rotation: turnBy("y", 90) };
    withTimed({
      ...staging, bodies: staging.bodies.map((one) => {
        if (one.id === "crate") return { ...one, start: { ...one.start!, place: at } };
        if (one.id !== "cart" || !("links" in one.rig)) return one;
        return { ...one, rig: {
          ...one.rig,
          sites: one.rig.sites!.map((site) => ({ ...site, turns: { about: { x: 0, y: 1, z: 0 }, count } })),
        } };
      }),
    }, (timed) => {
      const { pieces } = valueOf(layBase(timed));
      let reads = 0;
      const counted: ITimed = { ...timed, passes: { ...timed.passes,
        prepareSurfaces(stage) {
          const prepared = timed.passes.prepareSurfaces(stage);
          return new Proxy(prepared, {
            get(target, key, receiver) {
              if (key === "statements") ++reads;
              return Reflect.get(target, key, receiver);
            },
          });
        },
      } };
      const result = valueOf(settleTurns(counted, pieces, [FIRST]));
      const before = timed.staging.statements[FIRST]!.frames;
      const after = result.staging.statements[FIRST]!.frames;
      assert.equal(after[0], before[0]);
      assert.notEqual(after[1], before[1]);
      // The site below the crate faces down, so the positive turn cancels its yaw.
      assert.deepEqual(after[1], turnSite(timed.staging, before[1]!, count / 4));
      assert.ok(reads <= count, String(reads));
    });
  });

  test("meets at the nearest one, whether its body stood before or begins there", (): void => {
    for (const [from, degrees, count, met] of [
      ["begin", 160, 2, 180], ["begin", -100, 4, -90],
      ["begin", 130, 3, 120], ["half", 100, 4, 90],
    ] as const)
      play(drive(degrees, count, [stands("stands", from, "end")]), (world) => {
        near(chosen(world, met), 0, angle, `${degrees} degrees from ${from}, ${count} places`);
        near(offAt(world, 3, from === "begin" ? met : degrees), 0, angle, "a missed meeting does not snap the crate into place");
      });
  });

  test("of two that lie alike it takes the one with the lower number", (): void => {
    play(drive(90, 2, [stands("stands", "half", "end")]), (world) => {
      near(chosen(world, 0), 0, angle, "half way between both");
      near(offAt(world, 3, 90), 0, angle, "the crate keeps its turn after a missed meeting");
    });
  });

  test("is measured at one place where it fits as it is drawn, and else at all of them", (): void => {
    for (const [degrees, places, count, cart] of [
      [0, 1, 4, 1], [160, 4, 4, 1], [0, 1, 65536, 65536], [90, 8, 4, 2],
    ] as const) {
      const staging: IAutoMovieStaging = drive(degrees, count, [stands("stands", "half", "end")]);
      // The cart has driven half of its way by then, and the crate stands where it meets its top.
      const at = { position: { x: 0, y: 0.2, z: 2 }, rotation: turnBy("y", degrees) };
      withTimed({
        ...staging, bodies: staging.bodies.map((one) => {
          if (one.id === "crate") return { ...one, start: { ...one.start!, place: at } };
          if (one.id !== "cart" || cart === 1 || !("links" in one.rig)) return one;
          return {
            ...one,
            rig: {
              ...one.rig,
              sites: one.rig.sites!.map((site) => ({ ...site, turns: { about: { x: 0, y: 1, z: 0 }, count: cart } })),
            },
          };
        }),
      }, (timed) => {
        const { pieces } = valueOf(layBase(timed));
        let requests = 0;
        const counted: ITimed = {
          ...timed,
          passes: {
            ...timed.passes,
            prepareSurfaces(stage) {
              const surfaced = timed.passes.prepareSurfaces(stage);
              // Each candidate copies the prepared staging into one measurement.
              return new Proxy(surfaced, {
                get(target, key, receiver) {
                  if (key === "statements") ++requests;
                  return Reflect.get(target, key, receiver);
                },
              });
            },
          },
        };
        const settled = valueOf(settleTurns(counted, pieces, [FIRST]));
        assert.equal(requests, places, `${degrees} degrees`);
        assert.equal(settled === counted, places === 1);
        if (cart === 2) {
          // [0,3] and [1,1] both undo the mismatch. The former comes first.
          const frames = settled.staging.statements[FIRST]!.frames;
          assert.equal(frames[0], counted.staging.statements[FIRST]!.frames[0]);
          assert.notEqual(frames[1], counted.staging.statements[FIRST]!.frames[1]);
        }
      });
    }
  });

  test("stays as it is drawn where the turn is open", (): void => {
    play(drive(160, 2, [stands("stands", "half", "end", { turnY: { type: "open" } })]), (world, timed) =>
      assert.equal(frameOf(world, FIRST), frameOf({ timed }, FIRST)));
  });

  test("keeps its turn in the relation that goes on, and in a later leg", (): void => {
    play(drive(160, 2, [stands("first", "begin", "half"), stands("second", "half", "end")]), (world, timed) => {
      near(offAt(world, 3, 180), 0, angle, "behind the change of the relation");
      const rests = listRests(timed.staging, world.timed.staging);
      const again: ITimed = keepRests(timed, { bodies: new Set(), finished: { ...world.movement, rests } });
      for (const number of [FIRST, FIRST + 1]) assert.deepEqual(frameOf({ timed: again }, number), frameOf(world, number));
    });
  });
});
