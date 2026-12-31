import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeKitchenSink } from "./AutoMovieArchetypeKitchenSink";

test("carries the mixer of a kitchen sink behind the bowl in its worktop", (): void =>
  readPart(AutoMovieArchetypeKitchenSink.part(), (sink) => {
    sink.spans([-0.343, 0, -0.3175], [0.343, 1.0835, 0.3175]);
    assert.ok(Math.abs(sink.weigh().mass - 45) <= 1e-9);
    sink.stands("edge", [0, 0.914, 0.3175], [0, 1, 0]);
    sink.stands("bowl", [0, 0.914, 0], [0, 1, 0]);
    // The mixer stands in the middle of the 117.5 mm behind the bowl.
    sink.stands("mouth", [0, 0.9895, -0.15125], [0, -1, 0]);
    sink.stands("leverGrip", [0, 1.0835, -0.21125], [0, 1, 0]);
    sink.shifts("mouth", { tap: -50, lift: 39 }, [0, 0, 0]);
    sink.refuses({ tap: 50.1 }, { tap: -50.1 }, { lift: 39.1 });
    sink.omits("pouring");
  }));

test("lets water run into a kitchen sink where a stream is stated", (): void =>
  readPart(AutoMovieArchetypeKitchenSink.part({ stream: { flow: 1e-4, speed: 1, falls: 0.3 } }), (sink) =>
    sink.shifts("mouth", { pouring: 1 }, [0, 0, 0]),
  ));

test("refuses a kitchen sink with a bowl deeper than its worktop", (): void =>
  refusePart(AutoMovieArchetypeKitchenSink.part({ bowlDepth: 0.7 }), /positive/));
