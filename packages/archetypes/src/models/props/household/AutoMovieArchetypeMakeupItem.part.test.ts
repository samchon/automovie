import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCompactMirror } from "./AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeMakeupItem } from "./AutoMovieArchetypeMakeupItem";

test("opens a powder compact over its pan", () => {
  assertObjectPart(AutoMovieArchetypeCompactMirror.part(), { kg: 0.09, size: [undefined, 0.0228, undefined] });
  readObjects({ compact: AutoMovieArchetypeCompactMirror.part() }, ({ site }) => {
    // A quarter of the thickness lies under the pan, which is a fifth thick.
    assertTriple(site("compact", "pan").at, [0, 0.45 * 0.0228, 0], "pan");
    assertTriple(
      site("compact", "face", { lidHinge: 150 }).out,
      [0, Math.sqrt(3) / 2, 0.5],
      "mirror in the open lid",
    );
  });
});

test("lays a makeup brush on its butt and its widest bristles", () => {
  const part = AutoMovieArchetypeMakeupItem.part({ kind: "makeupBrush" });
  assertObjectPart(part, { kg: 0.0495, size: [0.03, undefined, undefined] });
  readObjects({ brush: part }, ({ site }) => {
    // The bristles stand 10.8 mm out over the butt, 187 mm away from it.
    const rise: number = Math.atan(10.8 / 187);
    const [sine, cosine] = [Math.sin(rise), Math.cos(rise)];
    const axis = (along: number): readonly [number, number, number] => [
      0,
      along * sine + 0.0042 * cosine,
      along * cosine - 0.0042 * sine,
    ];
    assertTriple(site("brush", "tip").at, axis(0.205), "end of the bristles");
    assertTriple(site("brush", "tip").out, [0, sine, cosine], "way of the bristles");
    assertTriple(site("brush", "grip").at, axis(0.0665), "hold of the handle");
  });
});

test("lays a mascara wand on the rim of its cap and its hairs", () => {
  const part = AutoMovieArchetypeMakeupItem.part({ kind: "mascaraWand" });
  assertObjectPart(part, { kg: 0.007, size: [0.018, undefined, undefined] });
  readObjects({ wand: part }, ({ site }) => {
    // The hairs stand 4.5 mm less out than the rim, 54.5 mm away from it.
    const fall: number = Math.atan(4.5 / 54.5);
    const [sine, cosine] = [Math.sin(fall), Math.cos(fall)];
    assertTriple(site("wand", "seat").at, [0, 0.009 * cosine, 0.009 * sine], "rim of the cap");
    assertTriple(site("wand", "seat").out, [0, -sine, cosine], "way of the rim");
    assertTriple(
      site("wand", "wandTip").at,
      [0, 0.009 * cosine - 0.067 * sine, 0.009 * sine + 0.067 * cosine],
      "end of the hairs",
    );
  });
});

test("fills a mascara tube between its bottom and its shoulder", () => {
  assertObjectPart(AutoMovieArchetypeMakeupItem.part({ kind: "mascaraTube" }), {
    kg: 0.018,
    size: [0.018, 0.0725 + 0.014, 0.018],
  });
  const part = AutoMovieArchetypeMakeupItem.part({ kind: "mascaraTube", mascara: { level: 0.75, density: 1000 } });
  readObjects({ tube: part }, ({ site, compiler }) => {
    assertTriple(site("tube", "wandSeat").at, [0, 0.0725, 0], "shoulder");
    const { parts, outputs = [] } = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "tube" },
        { type: "scene" },
      ),
    );
    const [paste] = outputs.flatMap(({ to }) => (to.type === "fill" ? [to] : []));
    // It fills three quarters of the room and keeps the form in which it lies.
    assert.deepEqual([paste?.share, paste?.density, paste?.repose], [0.75, 1000, 90]);
    const extent = AutoMovieGeometryModel.restExtent(
      parts.filter(({ id }) => id === paste!.part),
    );
    // The room is as wide as the tube without its walls, between the bottom and the shoulder.
    assertTriple([extent.max.x, extent.min.y, extent.max.y], [0.0072, 0.0018, 0.0707], "room");
  });
});
