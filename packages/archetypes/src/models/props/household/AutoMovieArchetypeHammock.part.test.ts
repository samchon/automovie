import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHammock } from "./AutoMovieArchetypeHammock";

const ref = AutoMovieArchetypeHammock.REFERENCE;

test("stands the hammock between its posts and swings on hanger", () => {
  const part = AutoMovieArchetypeHammock.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.span + ref.postDiameter, ref.anchorHeight, ref.bedWidth],
    tolerance: ref.ropeDiameter,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["top"]);
  assert.deepEqual(Object.keys(part.controls ?? {}).sort(), ["hanger"]);
});

test("swings the hammock bed about its anchor line and exposes load when laden", () => {
  const laden = AutoMovieArchetypeHammock.part({ laden: ref.sag + 0.12 });
  assert.deepEqual(Object.keys(laden.controls ?? {}).sort(), ["hanger", "load"]);
  readObjects({ hammock: AutoMovieArchetypeHammock.part() }, ({ site }) => {
    const restY: number = ref.barHeight - ref.sag + 0.5 * ref.bedThickness;
    const drop: number = ref.anchorHeight - restY;
    assertTriple(site("hammock", "top").at, [0, restY, 0], "bed at rest");
    const rad: number = (30 * Math.PI) / 180;
    assertTriple(
      site("hammock", "top", { hanger: 30 }).at,
      [0, ref.anchorHeight - drop * Math.cos(rad), -drop * Math.sin(rad)],
      "swung 30 deg",
    );
  });
});

test.each([[3.5, 2.1], [3.8, 2.1], [3.8, 2.3]] as const)(
  "joins both ends of a %d m frame to a %d m bed",
  (span, bedLength) => {
    readPartPieces(AutoMovieArchetypeHammock.part({ span, bedLength }), (extent) => {
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const centre = (piece: string) => {
          const { low, high } = extent(side + piece).x;
          return (low + high) / 2;
        };
        assertNear(centre("Post"), sign * span / 2, "fixed post");
        assertNear(centre("Bar"), sign * bedLength / 2, "spreader");
        assertNear(centre("Rope1"), sign * (span + bedLength) / 4, "rope between mounts");
      }
    });
  },
);

test("the outer rope ends on the narrower spread while the bed swings to either stop", () => {
  const bed = AutoMovieArchetypeHammock.part({ bedWidth: 1.4, swing: 18, build: { ropes: [-0.8, 0, 0.8] } });
  readPartPieces(bed, (extent) => {
    for (const side of ["left", "right"]) {
      for (const [rope, centre] of [["Rope1", -0.28], ["Rope2", 0], ["Rope3", 0.28]] as const) {
        const { low, high } = extent(side + rope).z;
        assertNear((low + high) / 2, centre, side + rope);
      }
    }
  });
  readObjects({ bed }, ({ site }) => {
    const drop = ref.anchorHeight - ref.barHeight + ref.sag - ref.bedThickness / 2;
    for (const hanger of [-18, -9, 0, 9, 18]) {
      const a = hanger * Math.PI / 180;
      assertTriple(site("bed", "top", { hanger }).at,
        [0, ref.anchorHeight - drop * Math.cos(a), -drop * Math.sin(a)], "hanging bed");
    }
  });
  readPart(bed, (held) => held.refuses({ hanger: -19 }, { hanger: 19 }));
});
