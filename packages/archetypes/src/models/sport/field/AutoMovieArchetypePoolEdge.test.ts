import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypePoolEdge } from "./AutoMovieArchetypePoolEdge";

const FREEBOARD: number = 0.3;
const SIZE: number = 0.5;
const EDGE = { freeboard: FREEBOARD, ledgeDepth: 1.2, ledgeWidth: 0.12 } as const;
const PLATFORM = {
  ...EDGE,
  platform: true,
  platformSize: SIZE,
  platformHeight: 0.6,
  slope: 10,
  gripHeight: 0.35,
  grip: 0.03,
  handRoom: 0.07,
} as const;
const SLOPE: number = (10 * Math.PI) / 180;
const NORMAL: IAutoMovieVector3 = { x: 0, y: Math.cos(SLOPE), z: Math.sin(SLOPE) };

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

describe("AutoMovieArchetypePoolEdge", (): void => {
  test("sets the rest ledge its depth under the water, standing its width out from the wall", (): void => {
    const edge = AutoMovieArchetypePoolEdge.part(EDGE);
    const fixture = openPartFixture({ edge });
    try {
      const restEdge = fixture.port("edge", "restEdge").at;
      near(restEdge[1], -FREEBOARD - EDGE.ledgeDepth, "ledge depth");
      near(restEdge[2], 0.12, "ledge width out from the wall");
      near(fixture.port("edge", "water").at[1], -FREEBOARD, "water level");
      near(fixture.extent("edge").max.z, 0.12, "ledge outer extent");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ edge });
  });

  test("gives a deck edge no platform and a starting platform its top, front and grip", (): void => {
    const deck = AutoMovieArchetypePoolEdge.part();
    const block = AutoMovieArchetypePoolEdge.part(PLATFORM);
    const fixture = openPartFixture({ deck, block });
    try {
      const deckSites = fixture.sites("deck");
      const blockSites = fixture.sites("block");
      for (const id of ["platform", "face", "backstrokeGrip"]) {
        assert.ok(!deckSites.includes(id), `deck edge ${id}`);
        assert.ok(blockSites.includes(id), `platform ${id}`);
      }
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ block });
  });

  test("puts the front edge on the sloped top half its size ahead of the centre, inside the wall line", (): void => {
    const block = AutoMovieArchetypePoolEdge.part(PLATFORM);
    const fixture = openPartFixture({ block });
    try {
      const p = fixture.port("block", "platform").at;
      const f = fixture.port("block", "face").at;
      const platform: IAutoMovieVector3 = { x: p[0], y: p[1], z: p[2] };
      const front: IAutoMovieVector3 = { x: f[0], y: f[1], z: f[2] };
      near(platform.y, -FREEBOARD + 0.6, "top above the water at its middle");
      const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(front, platform);
      near(AutoMovieGeometryVector3.dot(offset, NORMAL), 0, "front on the top's plane");
      near(AutoMovieGeometryVector3.length(offset), SIZE / 2, "half the top ahead");
      assert.ok(front.y < platform.y, "the top falls toward the water");
      assert.ok(front.z <= 1e-12, "the front stays inside the wall's line");
    } finally {
      fixture.close();
    }
  });

  test("hangs the backstroke grip at its height above the water, not beyond the wall", (): void => {
    const block = AutoMovieArchetypePoolEdge.part({ ...PLATFORM, slab: 0.08, handRoom: 0.05 });
    const fixture = openPartFixture({ block });
    try {
      const grip = fixture.port("block", "backstrokeGrip").at;
      near(grip[1], -FREEBOARD + 0.35, "grip height");
      assert.ok(grip[2] + PLATFORM.grip / 2 <= 1e-12, "grip within the wall");
    } finally {
      fixture.close();
    }
  });
});
