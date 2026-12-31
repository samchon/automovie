import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

const cases: readonly [AutoMovieArchetypeLight.IPartParams, number, number][] = [
  [{ kind: "candle", length: 0.164, kg: 0.052 }, 0, 0.164],
  [{ kind: "fireTorch", length: 0.82, kg: 0.64 }, 0, 0.82],
  [{ kind: "pendant", cord: 0.5, height: 0.2, kg: 1.12 }, -0.7, 0],
  [{ kind: "tableLamp", overall: 0.48, kg: 0.93 }, 0, 0.48],
  [{ kind: "floorLamp", overall: 1.65, kg: 4.2 }, 0, 1.65],
  [{ kind: "lantern", overall: 0.46, kg: 1.05 }, 0, 0.46],
];

test.each(cases)("forwards the light's height and weight for %j", (params, bottom, top) => {
  readObjects({ lamp: AutoMovieArchetypeLight.part(params) }, ({ extent, weigh }) => {
    const { min, max } = extent("lamp");
    assertNear(min.y, bottom, params.kind + " foot");
    assertNear(max.y, top, params.kind + " top");
    assertNear(weigh("lamp").mass, params.kg!, params.kind + " assembly");
  });
});
