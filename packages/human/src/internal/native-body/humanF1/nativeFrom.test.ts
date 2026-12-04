import { AutoMovieEngineLoftViewFullSource } from "@automovie/engine";
import type { IAutoMovieHumanF1NativeRoot } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";

import { mirror } from "../../conic/humanConicLoft/mirror";
import { part } from "../../conic/humanConicLoft/part";
import { source } from "../../conic/humanConicLoft/source";
import { prepare } from "../humanF1NativeLaw/prepare";
import { assemble } from "./assemble";
import { constructionFrom } from "./constructionFrom";
import { nativeFrom } from "./nativeFrom";

test("advances both mammary attachments without moving their skeletal courses", (): void => {
  const original = assemble();
  const baseline = constructionFrom(original).sources;
  const prepared = prepare(original, baseline);
  const fields = structuredClone(prepared.fields);
  const originalDimensions = [
    prepared.fields.wall.underbustWall,
    prepared.fields.wall.bustWall,
    prepared.fields.roots.breast,
  ].map(({ depth, breadth }) => [depth, breadth]);
  for (const dimensions of [
    fields.wall.underbustWall,
    fields.wall.bustWall,
    fields.roots.breast,
  ]) {
    dimensions.depth *= 1.2;
    dimensions.breadth *= 1.2;
  }

  const placed = nativeFrom(fields, prepared);
  assert.deepEqual(
    [
      prepared.fields.wall.underbustWall,
      prepared.fields.wall.bustWall,
      prepared.fields.roots.breast,
    ].map(({ depth, breadth }) => [depth, breadth]),
    originalDimensions,
  );
  const chest = AutoMovieEngineLoftViewFullSource.create(source(placed.body.trunk));
  const breast = placed.body.breast;
  for (const family of [breast, mirror(breast, breast.name + ".mirror")]) {
    const before = baseline.get(family.name);
    const ports = placed.nativePorts?.get(family.name);
    assert.ok(before !== undefined && ports !== undefined, family.name);
    const after = part(family, family.knots);
    assert.ok(after.stations[0]! > before.stations[0]!, family.name);
    const station: number = ports.railStations[0]!;
    assert.deepEqual(after.axis.at(station), before.axis.at(station), family.name);
    assert.ok(
      Math.abs(station - after.stations[0]! - ports.railDistances[0]!) < 1e-9,
      family.name,
    );

    const mound = AutoMovieEngineLoftViewFullSource.create(after);
    const ring = mound.pointAt(station);
    assert.ok(ports.rows.length >= 4, family.name);
    for (const quarter of [0, 1, 2, 3]) {
      const row: IAutoMovieHumanF1NativeRoot.IRootRow =
        ports.rows[Math.floor((quarter * ports.rows.length) / 4)]!;
      assert.deepEqual(row.actualParent, chest.point(...row.parentAddress), family.name);
      const sampled = ring(row.targetChildAddress[1]);
      for (const [k, value] of sampled.entries())
        assert.ok(Math.abs(value - row.actualChild[k]!) < 1e-8, family.name);
    }
  }
});
