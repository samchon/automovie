import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_BUILD_UNITS } from "../instrument-construction/INSTRUMENT_BUILD_UNITS";
import { stringsStringedConstruction } from "./stringsStringedConstruction";

const NUT = AutoMovieEngineVector3.create(0.2, 0.06, 0);
const BRIDGE = AutoMovieEngineVector3.create(-0.13, 0.05, 0);

function strung(count: number, atNut: number, atBridge: number) {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeInstrument.Affordance, AutoMovieArchetypeInstrument.Dimension>({
    material: "wood",
    name: "strings",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeInstrument.Dimension>("strings", INSTRUMENT_BUILD_UNITS, undefined),
  });
  builder.box("body", AutoMovieEngineVector3.create(0.4, 0.05, 0.2), AutoMovieEngineVector3.create(0, 0.025, 0));
  stringsStringedConstruction(builder, count, NUT, BRIDGE, atNut, atBridge);
  return builder.build(1);
}

function near(actual: number | undefined, expected: number, label: string): void {
  assert(actual !== undefined, `${label}: undefined`);
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("stringsStringedConstruction", (): void => {
  test("spreads the strings evenly across their span at each end, string1 on the -Z edge", (): void => {
    const strings = strung(4, 0.0165, 0.0345);
    for (let k: number = 1; k <= 4; ++k) {
      const at = strings.affordance(`string${k}` as const).frame.translation;
      const share: number = (k - 1) / 3 - 0.5;
      near(at.z, (share * 0.0165 + share * 0.0345) / 2, `string${k} across`);
      near(at.x, (NUT.x + BRIDGE.x) / 2, `string${k} middle`);
      near(at.y, (NUT.y + BRIDGE.y) / 2, `string${k} height`);
    }
    assert(strings.affordance("string1").frame.translation.z < 0, "string1 at -Z");
  });

  test("measures each string from the nut to the bridge and lays its bar along it", (): void => {
    const strings = strung(6, 0.043, 0.054);
    for (let k: number = 1; k <= 6; ++k) {
      const share: number = (k - 1) / 5 - 0.5;
      const from = AutoMovieEngineVector3.create(NUT.x, NUT.y, share * 0.043);
      const to = AutoMovieEngineVector3.create(BRIDGE.x, BRIDGE.y, share * 0.054);
      const string = strings.affordance(`string${k}` as const);
      assert.equal(string.kind, "bar");
      near(string.length,AutoMovieEngineVector3.distance(from, to), `string${k} length`);
      const along = AutoMovieEngineQuaternion.rotateVector(string.frame.rotation, AutoMovieEngineVector3.create(1, 0, 0));
      assert(string.length !== undefined, `string${k} length`);
      const unit = AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(from, to), 1 / string.length);
      near(Math.abs(AutoMovieEngineVector3.dot(along, unit)), 1, `string${k} bar along the string`);
    }
  });
});
