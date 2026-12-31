import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCarriage } from "./land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeMotorcycle } from "./land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypeWagon } from "./land/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeDinghy } from "./water/AutoMovieArchetypeDinghy";
import { AutoMovieArchetypeDoubleScull } from "./water/AutoMovieArchetypeDoubleScull";

/** At the lift limit the pole's top reaches the underside at the distance to the front corner. */
function checkLift(part: IAutoMoviePartAssembly, deck: string, front: string): void {
  const fixture = openPartFixture({ cart: part });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("cart"));
    const piece = (name: string) => {
      const parts = scene.parts.filter(({ id }) => id.endsWith(name));
      assert.equal(parts.length, 1, name);
      return AutoMovieGeometryModel.restExtent(parts);
    };
    const under = piece(deck).min.y;
    const corner = piece(front).max;
    const [, height, mark] = fixture.port("cart", "frontLeftSpinMark").at;
    // A level pole with a pin 100 mm ahead of the axle and a radius of 40 mm.
    const pin = mark - height + 0.1;
    const reach = Math.hypot(corner.x, corner.z - pin, under - height);
    const angle = Math.asin((under - height - 0.04) / reach);
    const limit = angle * 180 / Math.PI;
    assert.ok(limit > 0 && limit < 90);
    readPart(part, (cart) => {
      const inside = angle - 0.00001;
      assertTriple(cart.port("coupling", { drawbarPitch: -inside * 180 / Math.PI }).at,
        [0, height + 2.7 * Math.sin(inside), pin + 2.7 * Math.cos(inside)], "raised coupling");
      cart.refuses({ drawbarPitch: -limit - 0.001 });
    });
  } finally {
    fixture.close();
  }
}

test("vehicle travel stops the carriage pole under the driver's footboard", () => {
  for (const footDrop of [0.4, 0.45])
    checkLift(AutoMovieArchetypeCarriage.part({ poleLength: 2.8, poleDiameter: 0.08, poleHitch: 0.1, footDrop }),
      "body-footboard", "body-footboard");
});

test("vehicle travel stops the wagon tongue under the bed", () => {
  for (const bedRise of [0.2, 0.25])
    checkLift(AutoMovieArchetypeWagon.part({
      frontWheelDiameter: 1.1, tongueHeight: 0.55, wheelbase: 1.9, poleHitch: 0.1,
      poleDiameter: 0.08, poleLength: 2.8, bedRise, width: 1, board: 0.03, track: 1.6,
    }), "body-bedFloor", "body-bedFront");
});

test("vehicle travel keeps motorcycle grips on the same arc under a replacement seat drawing", () => {
  const params = {
    kind: "motorcycle", bodyWidth: 0.36, pegLength: 0.14, steeringLock: 30,
    build: { footrest: { clear: 0.02, depth: 0.06 } },
  } as const;
  const plain = AutoMovieArchetypeMotorcycle.part(params);
  const drawn = AutoMovieArchetypeMotorcycle.part({ ...params, drawings: {
    "body-seat": { type: "bevel", width: 0.32, height: 0.07, depth: 0.4, inset: 0.01 },
  } });
  const fixture = openPartFixture({ plain, drawn: AutoMovieArchetypePart.use(drawn, { detail: "high" }) });
  try {
    const seat = (name: string) => {
      const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(name));
      const part = scene.parts.find(({ id }) => id.endsWith("body-seat"));
      assert.ok(part);
      return part.geometry;
    };
    assert.notDeepEqual(seat("drawn"), seat("plain"));
    for (const [side, x] of [["left", 0.27], ["right", -0.27]] as const) {
      assertNear(fixture.port("drawn", side + "Footrest").at[0], x, side);
      const grip = side + "Grip";
      for (const steering of [-30, 0, 30]) {
        const hand = fixture.port("drawn", grip, { steering });
        assert.deepEqual(hand, fixture.port("plain", grip, { steering }));
        if (steering !== 0) assert.notDeepEqual(hand.at, fixture.port("plain", grip).at);
      }
    }
  } finally {
    fixture.close();
  }
});

test("vehicle travel follows the dinghy forestay as the rig and sheet reach change", () => {
  for (const [length, mainArea, run] of [[4, 5, 0.3], [4.2, 6, 0.6]] as const) {
    const part = AutoMovieArchetypeDinghy.part({
      length, mainArea, boom: 2.5,
      build: { sheet: { ...AutoMovieArchetypeDinghy.BUILD.sheet, handAhead: run - 0.05 } },
    });
    readPart(part, (boat) => {
      const mast = length / 4;
      const free = Math.hypot(run, 0.57);
      boat.stands("mainSheet", [0, 0.7, run - 0.05], [0, run / free, -0.57 / free]);
      boat.stands("clew", [0, 1.18, mast - 2.5]);
      boat.stands("tillerEnd", [0, 0.42, 0.87 - length / 2]);
      const foot = length / 2 - 0.0085;
      const rise = 1.18 + 0.6 * (2 * mainArea / 2.5) - 0.31;
      const reach = (rise * (mast + 0.12 - foot) - (mast - foot) * 0.44) / Math.hypot(rise, mast - foot);
      for (const sign of [-1, 1]) {
        const turn = sign * 20;
        assertNear(boat.port("jibClew", { jib: turn }).at[0], reach * Math.sin(turn * Math.PI / 180), "jib");
        boat.shifts("mainSheet", { sheetSwing: sign * 90 }, [sign * run, 0, -run]);
        boat.shifts("tillerEnd", { rudder: turn }, [
          0.87 * Math.sin(turn * Math.PI / 180), 0, 0.87 * (Math.cos(turn * Math.PI / 180) - 1),
        ]);
      }
    });
  }
});

test("vehicle travel keeps four sculls on the stepped locks at two spans", () => {
  for (const [length, span, step] of [[10, 1.6, 0.01], [10.5, 1.64, 0.02]] as const)
    readPart(AutoMovieArchetypeDoubleScull.part({
      length, span, workStep: step, handleStep: 0.05, workHeight: 0.18, seatHeight: 0.15,
      lockAstern: 0.035, bowAhead: 0.83, strokeAstern: 0.96,
    }), (boat) => {
      for (const [station, z] of [["bow", 0.795], ["stroke", -0.995]] as const)
        for (const [side, sign] of [["Left", -1], ["Right", 1]] as const) {
          const name = station + side;
          const height = sign < 0 ? 0.33 + step : 0.33;
          const rest = sign < 0 ? Math.atan2(0.05 - step, span / 2) : 0;
          for (const [sweep, dip] of [[0, 0], [-60, -20], [60, 15]] as const) {
            const state = { [name + "Sweep"]: sweep, [name + "Dip"]: dip };
            const tilt = rest - dip * Math.PI / 180;
            const yaw = sweep * Math.PI / 180;
            const level = Math.cos(tilt);
            const { at, out } = boat.port(name + "Tip", state);
            assertTriple(out, [sign * level * Math.cos(yaw), -Math.sin(tilt), level * Math.sin(yaw)], name);
            assertTriple([at[0] - 2.02 * out[0], at[1] - 2.02 * out[1], at[2] - 2.02 * out[2]],
              [sign * span / 2, height, z], name);
          }
        }
    });
});
