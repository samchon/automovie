import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanGroup,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanGroup } from "@automovie/motions";

import { assert, describe, it } from "../../../../test/src/support/unit";

describe("AutoMovieMotionHumanGroup.wave", () => {
  const wave: IAutoMovieMotionHumanGroup.IWave = {
    ensemble: ensemble("stand", "stadium", [
      { x: 7, y: 3, z: 22 },
      { x: 1, y: 2, z: 10 },
      { x: 3, y: 1, z: 7 },
    ]),
    from: { x: 1, y: 0, z: 10 },
    direction: { x: 0, y: 0, z: 1 },
    time: 9,
  };

  it("delays a seat twelve metres ahead by one second and starts rear seats at the cue", () => {
    assert.deepEqual(AutoMovieMotionHumanGroup.wave(wave), [
      { member: 0, rise: 10, peak: 10.375, down: 10.75 },
      { member: 1, rise: 9, peak: 9.375, down: 9.75 },
      { member: 2, rise: 9, peak: 9.375, down: 9.75 },
    ]);
  });

  it("changes the onset and phrase length using the authored speed and width", () => {
    const [ahead] = AutoMovieMotionHumanGroup.wave({ ...wave, speed: 6, width: 3 });
    assert.deepEqual(ahead, { member: 0, rise: 11, peak: 11.25, down: 11.5 });
  });

  it("identifies the parameter with nonpositive speed or invalid width", () => {
    assert.throws(() => AutoMovieMotionHumanGroup.wave({ ...wave, speed: 0 }), {
      kind: "parameter", axis: "speed",
    });
    for (const width of [-1, Infinity])
      assert.throws(() => AutoMovieMotionHumanGroup.wave({ ...wave, width }), {
        kind: "parameter", axis: "width",
      });
  });
});

describe("AutoMovieMotionHumanGroup.applause", () => {
  const props: IAutoMovieMotionHumanGroup.IApplause = {
    ensemble: seats(24),
    start: 5,
    end: 6,
  };

  it("locks every synchronized member to the opening cue and half-second beat", () => {
    const synchronized = AutoMovieMotionHumanGroup.applause({ ...props, sync: 1 });
    assert.deepEqual(synchronized, Array.from({ length: 24 }, (_, member) => ({
      member,
      claps: [5, 5.5],
    })));
  });

  it("retains each seeded solo schedule when a seat is added", () => {
    const solo = AutoMovieMotionHumanGroup.applause(props);
    const extended = AutoMovieMotionHumanGroup.applause({ ...props, ensemble: seats(25) });
    assert.equal(solo.length, 24);
    assert.deepEqual(extended.slice(0, solo.length), solo);
    assert.equal(solo[0]!.claps[0], 5);

    for (const [index, { member, claps }] of solo.entries()) {
      assert.equal(member, index);
      const period = claps[1]! - claps[0]!;
      assert.ok(1 / 4.4 - 1e-9 <= period && period <= 1 / 3.6 + 1e-9);
      assert.ok(claps.every((time) => 5 <= time && time < 6));
    }
  });

  it("selects complete solo or synchronized tracks in partial synchrony", () => {
    const solo = AutoMovieMotionHumanGroup.applause(props);
    const mixed = AutoMovieMotionHumanGroup.applause({ ...props, sync: 0.5 });
    let joined = 0;
    for (const [index, { member, claps }] of mixed.entries()) {
      assert.equal(member, index);
      if (claps.length === 2 && claps[0] === 5 && claps[1] === 5.5) ++joined;
      else assert.deepEqual(claps, solo[index]!.claps);
    }
    assert.ok(0 < joined && joined < mixed.length);
  });

  it("refuses invalid timing and synchrony before scheduling a track", () => {
    assert.throws(() => AutoMovieMotionHumanGroup.applause({ ...props, sync: 1.01 }), {
      kind: "parameter", axis: "sync",
    });
    assert.throws(() => AutoMovieMotionHumanGroup.applause({ ...props, start: -Infinity }), {
      kind: "parameter", axis: "start",
    });
    assert.throws(() => AutoMovieMotionHumanGroup.applause({ ...props, end: props.start }), {
      kind: "parameter", axis: "end",
    });
    assert.throws(() => AutoMovieMotionHumanGroup.applause({ ...props, sync: 1, end: 2 ** 32 }), /array capacity/);
  });
});

function seats(count: number): IAutoMovieMotionHumanEnsemble.IEnsemble {
  return ensemble("seats", "closing-night", Array.from({ length: count }, (_, x) => ({ x, y: 0, z: 0 })));
}

function ensemble(
  id: string,
  seed: string,
  places: readonly IAutoMovieVector3[],
): IAutoMovieMotionHumanEnsemble.IEnsemble {
  return {
    input: {
      id, seed, count: places.length,
      get bodies(): never {
        throw new Error("Scheduling the prepared audience does not need its body pool");
      },
    },
    members: places.map((at, index): IAutoMovieMotionHumanEnsemble.IMember => {
      const subject = `${id}.${index}`;
      return {
        index,
        subject,
        role: null,
        get body(): never {
          throw new Error("Scheduling a prepared member does not need anatomy");
        },
        pool: 0,
        attributes: {},
        proficiency: { type: "level", level: "trained" },
        place: { at, yaw: 90 },
        slot: null,
        detail: "full",
        prop: (name: string): string => `${subject}.${name}`,
      };
    }),
  };
}
