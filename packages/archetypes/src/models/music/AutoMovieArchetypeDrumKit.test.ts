import { describe, test } from "vitest";

import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeDrumKit } from "./AutoMovieArchetypeDrumKit";

const { REFERENCE, create } = AutoMovieArchetypeDrumKit;

describe("AutoMovieArchetypeDrumKit", (): void => {
  test("reports a pedal whose toe reaches the floor", (): void => {
    assertArchetypeFault(create({ ...REFERENCE, pedalHeight: 0.06 }), /[Pp]edal\S* reaches .* below/);
  });

  test("reports a floor tom that reaches the bass drum", (): void => {
    assertArchetypeFault(create({ ...REFERENCE, floorTomSide: 0.3, floorTomBack: 0.1 }), /bassDrum enters .* into tomFloor/);
  });
});
