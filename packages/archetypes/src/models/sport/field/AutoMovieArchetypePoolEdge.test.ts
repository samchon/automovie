import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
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

  test.each([4, 10])("puts the front edge on the sloped top half its size ahead of the centre, inside the wall line at %d degrees", (slope): void => {
    const angle = slope * Math.PI / 180;
    const normal: IAutoMovieVector3 = { x: 0, y: Math.cos(angle), z: Math.sin(angle) };
    const block = AutoMovieArchetypePoolEdge.part({ ...PLATFORM, slope });
    const fixture = openPartFixture({ block });
    try {
      const p = fixture.port("block", "platform").at;
      const f = fixture.port("block", "face").at;
      const platform: IAutoMovieVector3 = { x: p[0], y: p[1], z: p[2] };
      const front: IAutoMovieVector3 = { x: f[0], y: f[1], z: f[2] };
      near(platform.y, -FREEBOARD + 0.6, "top above the water at its middle");
      const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(front, platform);
      near(AutoMovieGeometryVector3.dot(offset, normal), 0, "front on the top's plane");
      near(AutoMovieGeometryVector3.length(offset), SIZE / 2, "half the top ahead");
      assert.ok(front.y < platform.y, "the top falls toward the water");
      assert.ok(front.z <= 1e-12, "the front stays inside the wall's line");
      const model = prepareArchetype(AutoMovieArchetypePoolEdge.create({
        ...AutoMovieArchetypePoolEdge.REFERENCE, ...PLATFORM, slope,
      }, 1));
      const centre = model.site("platform");
      const face = model.site("face");
      near(centre.y - model.site("water").y, 0.6, "platform above water");
      near(centre.y - face.y, SIZE / 2 * Math.sin(angle), "fall to the front");
      near(face.z - centre.z, SIZE / 2 * Math.cos(angle), "run to the front");
    } finally {
      fixture.close();
    }
  });

  test("allocates the stated mass only to the wall and ledge when the platform is absent", () => {
    const colors = { wall: "#bed283", pedestal: "#af4638", platform: "#9caeba", grip: "#234471" };
    const fixture = openPartFixture({
      bare: AutoMovieArchetypePoolEdge.part({ ...EDGE, massKg: 2800, colors }),
      equipped: AutoMovieArchetypePoolEdge.part({ ...PLATFORM, massKg: 2910, colors }),
    });
    try {
      near(fixture.weigh("bare").mass, 2800, "wall and ledge");
      near(fixture.weigh("equipped").mass, 2910, "wall with starting platform");
      near(fixture.extent("bare").max.y, 0, "clear deck");
      const { model } = prepareArchetype(AutoMovieArchetypePoolEdge.create({
        ...AutoMovieArchetypePoolEdge.REFERENCE, ...EDGE, platform: false,
      }, 1));
      for (const name of ["platform", "face", "backstrokeGrip"])
        assert.ok(!model.affordances.some(({ id }) => id === name));
      assert.deepEqual(tallyPartColors(fixture, "bare"), { [colors.wall]: 2 });
      assert.deepEqual(tallyPartColors(fixture, "equipped"), {
        [colors.wall]: 2, [colors.pedestal]: 1, [colors.platform]: 1, [colors.grip]: 1,
      });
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
