import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createCartRig } from "../test/trial/createCartRig";
import { createExcavatorRig } from "../test/trial/createExcavatorRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { poseExcavator } from "../test/trial/poseExcavator";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { playMovement } from "./playMovement";

const RADIUS: number = 0.25;
const CART: number = 1;
const LOAD: number = 2;
const OTHER: number = 3;
const MACHINE: number = 4;
const PIPE: number = 5;

const placeAt = (x: number, z: number) => ({
  position: { x, y: RADIUS, z },
  rotation: TRIAL_ORIGIN.rotation,
});
const block = (id: string) =>
  createBlockRig({
    id,
    half: { x: 0.1, y: 0.1, z: 0.1 },
    mass: 1,
    sites: [{ id: "under", frame: TRIAL_ORIGIN }],
  });
const travels = (body: string, x: number) =>
  baseOf(`${body}Travels`, body, spanOf(atMoment("begin"), atMoment("end")), [], {
    root: {
      in: TRIAL_WORLD,
      keys: [
        { at: atMoment("begin"), place: placeAt(x, 0) },
        { at: atMoment("end"), place: placeAt(x, 2) },
      ],
    },
  });

/**
 * Two carts that roll beside each other, a load on the first one until the
 * half, and a pipe at the bucket of a machine for the whole time.
 */
const STAGING: IAutoMovieStaging = {
  ...TRIAL_SETTING,
  id: "beside",
  end: atMoment("end"),
  bodies: [
    placeGround(),
    placeBody("cart", createCartRig("cart", [{ id: "rear" }]), {
      place: placeAt(0, 0),
    }),
    placeBody("load", block("load"), { place: placeAt(0, 0) }),
    placeBody("other", createCartRig("other", [{ id: "rear" }]), {
      place: placeAt(3, 0),
    }),
    placeBody(
      "machine",
      createExcavatorRig(1),
      { values: poseExcavator(9, 0, -60) },
      true,
    ),
    placeBody("pipe", block("pipe")),
  ],
  statements: [
    momentAt("begin", 0),
    momentAt("half", 2),
    momentAt("end", 4),
    travels("cart", 0),
    travels("other", 3),
    ...["cart", "other"].map(
      (body) =>
        ({
          type: "relation",
          id: `${body}Rolls`,
          during: spanOf(atMoment("begin"), atMoment("end")),
          a: onBody("ground", "floor"),
          b: onBody(body, "rearTread"),
          meet: "surfaces",
          hold: {
            turnX: { type: "open" },
            turnY: { type: "open" },
            turnZ: { type: "open" },
          },
        }) as const,
    ),
    {
      type: "relation",
      id: "rides",
      during: spanOf(atMoment("begin"), atMoment("half")),
      a: onBody("cart"),
      b: onBody("load"),
      meet: "frames",
    },
    {
      type: "relation",
      id: "hangs",
      during: spanOf(atMoment("begin"), atMoment("end")),
      a: onBody("machine", "hook"),
      b: onBody("pipe"),
      meet: "frames",
    },
  ],
};

const valueOf = <Value>(
  result: IAutoMovieStagingResult<Value, unknown>,
): Value => {
  assert.ok(
    result.success,
    result.success
      ? ""
      : JSON.stringify(
          result.errors.map(({ segments, reason }) => ({ segments, reason })),
        ),
  );
  return result.value;
};
const begin = (timed: ITimed): IMovement =>
  valueOf(
    playMovement(timed, {
      ...valueOf(layBase(timed)),
      led: [],
      corrections: [],
      masses: [],
    }),
  );

/** A curve that goes from 0 to a value and back within a second, resting at both ends. */
const bump = (
  kind: IAutoMovieStagedCurve["kind"],
  width: IAutoMovieStagedCurve["width"],
  start: number,
  value: number,
): IAutoMovieStagedCurve => ({
  kind,
  width,
  times: Float64Array.of(start, start + 0.5, start + 1),
  coefficients: Float64Array.from({ length: 8 * width }, (_, index) => {
    // Along 0.5 s the cubic a + b t^2 + c t^3 rests at both ends.
    const [a, b, c]: readonly [number, number, number] =
      index < 4 * width
        ? [0, 12 * value, -16 * value]
        : [value, -12 * value, 16 * value];
    if (index % (4 * width) >= 4) return 0;
    return [a, 0, b, c][index % 4]!;
  }),
});

/** The first component of the root of a body goes aside. */
const aside = (
  movement: IMovement,
  body: number,
  start: number,
): IAutoMovieResolvedPieces => {
  const entry: IAutoMovieResolvedPieces = movement.pieces.find(
    (one) => one.body === body,
  )!;
  return {
    body,
    interval: { start, end: start + 1 },
    holder: entry.holder,
    place: bump("place", 3, start, 0.1),
    attitude: null,
    coordinates: entry.coordinates.map(() => null),
    still: new Float64Array(entry.still.length),
  };
};

/** One joint of a body goes aside. */
const bent = (
  movement: IMovement,
  body: number,
  coordinate: number,
  start: number,
): IAutoMovieResolvedPieces => {
  const entry: IAutoMovieResolvedPieces = movement.pieces.find(
    (one) => one.body === body,
  )!;
  return {
    body,
    interval: { start, end: start + 1 },
    holder: entry.holder,
    place: null,
    attitude: null,
    coordinates: entry.coordinates.map((_, index) =>
      index === coordinate ? bump("scalar", 1, start, 5) : null,
    ),
    still: new Float64Array(entry.still.length),
  };
};

const own = (
  { pieces }: IMovement,
  body: number,
): readonly IAutoMovieResolvedPieces[] =>
  pieces.filter((one) => one.body === body);

/** The movement laid on from an earlier one is the one that is laid from nothing. */
const compare = (
  timed: ITimed,
  start: IMovement,
  corrections: readonly IAutoMovieResolvedPieces[],
): IMovement => {
  const again: IMovement = valueOf(
    playMovement(timed, { ...start, corrections }),
  );
  const { made: _, ...bare } = start;
  const anew: IMovement = valueOf(
    playMovement(timed, { ...bare, corrections }),
  );
  assert.deepEqual(again.pieces, anew.pieces);
  assert.deepEqual(again.slips, anew.slips);
  return again;
};

describe("A movement that is laid on from another one", (): void => {
  test("keeps every curve when nothing has changed", (): void => {
    withTimed(STAGING, (timed) => {
      const start: IMovement = begin(timed);
      const again: IMovement = compare(timed, start, []);
      for (const body of [CART, LOAD, OTHER, MACHINE, PIPE])
        own(start, body).forEach((one, index) =>
          assert.equal(own(again, body)[index], one),
        );
    });
  });

  test("lays what bears a load, the load and the wheel, and no body beside them", (): void => {
    withTimed(STAGING, (timed) => {
      const start: IMovement = begin(timed);
      const moved: IMovement = compare(timed, start, [aside(start, CART, 0.5)]);
      assert.notEqual(own(moved, CART)[0], own(start, CART)[0]);
      for (const body of [OTHER, MACHINE, PIPE])
        own(start, body).forEach((one, index) =>
          assert.equal(own(moved, body)[index], one, `body ${body}`),
        );
    });
  });

  test("lets a load rest where it is put down, also when its bearer comes there otherwise", (): void => {
    withTimed(STAGING, (timed) => {
      const start: IMovement = begin(timed);
      // Its middle is the second at which the load is let go.
      const moved: IMovement = compare(timed, start, [aside(start, CART, 1.5)]);
      assert.notDeepEqual(own(moved, LOAD).at(-1), own(start, LOAD).at(-1));
    });
  });

  test("moves what hangs on a joint in the time of the change alone", (): void => {
    withTimed(STAGING, (timed) => {
      const start: IMovement = begin(timed);
      const moved: IMovement = compare(timed, start, [
        bent(start, MACHINE, 1, 1),
      ]);
      own(start, CART).forEach((one, index) =>
        assert.equal(own(moved, CART)[index], one),
      );
    });
  });

  test("fits a root in the axes of a moving bearer anew only while that one moves otherwise", (): void => {
    // The pipe goes along its own way in the world, and is written in the axes of the hook.
    withTimed({ ...STAGING, statements: [...STAGING.statements, travels("pipe", 1)] }, (bare) => {
      const seconds: number[] = [];
      const timed: ITimed = {
        ...bare,
        passes: { ...bare.passes, sweepTree: (props) => {
          if (props.pose.body === MACHINE) seconds.push(props.pose.values[1]!);
          return bare.passes.sweepTree(props);
        } },
      };
      const start: IMovement = begin(timed);
      const moved: IMovement = compare(timed, start, [bent(start, MACHINE, 1, 1)]);
      const read = (made: boolean): number => {
        const { made: parts, ...rest } = moved;
        seconds.length = 0;
        valueOf(playMovement(timed, { ...rest, ...(made && parts !== undefined ? { made: parts } : {}), corrections: [bent(start, MACHINE, 1, 1), bent(start, MACHINE, 2, 3)] }));
        return seconds.length;
      };
      compare(timed, moved, [bent(start, MACHINE, 1, 1), bent(start, MACHINE, 2, 3)]);
      compare(timed, moved, [bent(start, MACHINE, 2, 1)]);
      const [again, anew]: readonly [number, number] = [read(true), read(false)];
      assert.ok(again < 0.6 * anew, `${again} and ${anew} sweeps`);
    });
  });

  test("takes a correction off again without a trace", (): void => {
    withTimed(STAGING, (timed) => {
      const start: IMovement = begin(timed);
      const moved: IMovement = compare(timed, start, [
        aside(start, CART, 1.5),
        bent(start, MACHINE, 1, 1),
      ]);
      const back: IMovement = compare(timed, moved, []);
      assert.deepEqual(back.pieces, start.pieces);
    });
  });
});
