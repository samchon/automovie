import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeValve } from "./AutoMovieArchetypeValve";

test("declares a 4 in gate valve with wheel control and coupled gate", (): void => {
  readPart(AutoMovieArchetypeValve.part({ model: "4in" }), (valve) => {
    assert.ok(Math.abs(valve.weigh().mass - 65) <= 1e-6);
    assert.deepEqual(valve.sites(), ["wheel"]);
    assert.ok(Math.abs(valve.port("wheel").at[1] - (0.1 + 0.61)) <= 1e-6);
  });
});

test("declares a 6 in gate valve with custom spoke count", (): void => {
  readPart(AutoMovieArchetypeValve.part({ model: "6in", spokes: 6 }), (valve) => {
    assert.ok(Math.abs(valve.weigh().mass - 105) <= 1e-6);
    assert.ok(Math.abs(valve.port("wheel").at[1] - (0.13 + 0.789)) <= 1e-6);
  });
});

test("refuses zero spokes or a bonnet shorter than its wall", (): void => {
  refusePart(AutoMovieArchetypeValve.part({ spokes: 0 }), /spoke/i);
  refusePart(
    AutoMovieArchetypeValve.part({ bonnetHeight: 0.01, pipeWall: 0.008 }),
    /bonnet/i,
  );
});

test("keeps physical dimensions, sites and ports in high detail", (): void => {
  assertPartDetail(AutoMovieArchetypeValve.part(), {
    ports: ["wheel"],
    label: "valve",
  });
});

test("refuses an explicit model on a specimen valve and requires authored published sizes", (): void => {
  refusePart(
    AutoMovieArchetypeValve.part({ source: "specimen", model: "4in", bore: 0.08, height: 0.5, wheel: 0.2 }),
    /Unknown option on model/,
  );
  refusePart(
    AutoMovieArchetypeValve.part({ source: "specimen", bore: 0.08, height: 0.5 }),
    /specimen has a wheel/i,
  );
});
