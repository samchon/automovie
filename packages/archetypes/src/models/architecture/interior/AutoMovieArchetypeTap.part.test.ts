import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeTap } from "./AutoMovieArchetypeTap";

const RADIAN = Math.PI / 180;

test("turns the lever of a tap and lifts it in its turned plane over a still spout", (): void =>
  readPart(AutoMovieArchetypeTap.part(), (tap) => {
    assert.ok(Math.abs(tap.weigh().mass - 1) <= 1e-9);
    // The middles of the published ranges: 157.5 mm high, 107.5 mm out and 75.5 mm up.
    tap.stands("mouth", [0, 0.0755, 0.1075], [0, -1, 0]);
    // The free half of a lever 90 mm long that starts 20 mm behind the axis.
    tap.stands("leverGrip", [0, 0.1695, 0.0475], [0, 1, 0]);
    tap.shifts("leverGrip", { lever: 90 }, [0.0475, 0, -0.0475]);
    const [sine, cosine] = [Math.sin(25 * RADIAN), Math.cos(25 * RADIAN)];
    const up = 0.012 * cosine + 0.0675 * sine - 0.012;
    const out = 0.0675 * cosine - 0.012 * sine - 0.02;
    tap.shifts("leverGrip", { lift: 25 }, [0, up, out - 0.0475]);
    tap.shifts("leverGrip", { lever: 90, lift: 25 }, [out, up, -0.0475]);
    tap.shifts("mouth", { lever: 90, lift: 25 }, [0, 0, 0]);
    tap.refuses({ lever: 90.1 }, { lever: -0.1 }, { lift: 25.1 }, { lift: -0.1 });
  }));

test("lets water run from a tap only where a stream is stated", (): void => {
  readPart(AutoMovieArchetypeTap.part(), (dry) => dry.omits("pouring"));
  readPart(AutoMovieArchetypeTap.part({ stream: { flow: 1e-4, speed: 1, falls: 0.2 } }), (wet) => {
    wet.shifts("mouth", { pouring: 1 }, [0, 0, 0]);
    wet.refuses({ pouring: 1.1 });
  });
});

test("keeps the stated sizes of a tap at both ends of its published ranges", (): void => {
  for (const [height, reach, outlet] of [
    [0.146, 0.106, 0.056],
    [0.169, 0.109, 0.095],
  ] as const)
    readPart(AutoMovieArchetypeTap.part({ height, reach, outlet }), (tap) => {
      tap.stands("mouth", [0, outlet, reach]);
      tap.stands("leverGrip", [0, height + 0.012, 0.0475]);
    });
});

test("refuses a tap whose lever has no width", (): void =>
  refusePart(AutoMovieArchetypeTap.part({ leverWidth: 0 }), /positive/));
