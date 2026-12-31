import { AutoMovieGeometryModel } from "@automovie/geometry";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeAircraft } from "./AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "./AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft } from "./AutoMovieArchetypeSpacecraft";

test("flight controls sweep the flap chord of the specified wing while the wheelbase stays fixed", () => {
  const surfaces = AutoMovieArchetypeAircraft.BUILD.surfaces;
  const build = {
    wheelbase: 1.8,
    surfaces: { ...surfaces, flap: { ...surfaces.flap, chord: 0.3, turn: 60 } },
  };
  for (const [wingArea, chord] of [[18, 1.5], [21.6, 1.8]] as const)
    readPart(AutoMovieArchetypeAircraft.part({ length: 9, span: 12, height: 3, mass: 1010, wingArea, build }), (plane) => {
      plane.spans([-6, 0, -6.3], [6, 3, 2.7]);
      assertNear(plane.weigh().mass, 1010, "airframe");
      plane.stands("noseWheelMark", [0, 0.18, 1.98]);
      for (const side of ["left", "right"]) {
        const edge = side + "FlapEdge";
        assertNear(plane.port(edge).at[2], 0.9 - chord, edge);
        plane.shifts(edge, { flapLever: 45 }, [0, -0.15 * chord * Math.sqrt(3), 0.15 * chord]);
      }
      plane.refuses({ flapLever: 46 });
      plane.rejectsDrive({ leftFlap: 1 });
    });
});

test("flight gearbox turns the tail tips around the hub of the resized boom", () => {
  const part = AutoMovieArchetypeHelicopter.part({
    width: 1.6, length: 12, height: 3.4, rotor: 10, tailRotor: 1.6,
    form: { boomRatio: 0.5, tailHubOffset: 0.15 },
    build: { tailRotor: { ...AutoMovieArchetypeHelicopter.BUILD.tailRotor, gearing: 6 } },
  });
  readPart(part, (craft) => {
    craft.stands("mainBlade0Tip", [5, 3.25, 0]);
    // The sills of all four doors lie in the sides of a cabin 1.6 m wide.
    for (const row of ["Front", "Rear"])
      for (const [side, x] of [["left", 0.8], ["right", -0.8]] as const)
        assertNear(craft.port(`${side}${row}SillEdge`).at[0], x, side + row);
    // The disc spans 1.6 m and ends 12 m behind the forward tip of the main rotor.
    craft.stands("tailBlade0Tip", [0.23, 2.5, -6.2]);
    craft.stands("tailBlade1Tip", [0.23, 0.9, -6.2]);
    for (const [mainRotor, z] of [[15, -5.4], [-15, -7]] as const) {
      const state = { mainRotor };
      assertTriple(craft.port("tailBlade0Tip", state).at, [0.23, 1.7, z], "quarter turn");
    }
    craft.rejectsDrive({ tailRotor: 90 });
  });
});

test("flight deck seats and rails follow the cabin walls and keep the boarding passage clear", () => {
  const part = AutoMovieArchetypeSpacecraft.part({
    length: 8, width: 4.6, cabinHeight: 3, hatchHeight: 2.15, walkwayLength: 3.6,
    build: {
      skin: 0.1,
      nose: { ...AutoMovieArchetypeSpacecraft.BUILD.nose, length: 0.25 },
      handrail: { ...AutoMovieArchetypeSpacecraft.BUILD.handrail, height: 1.5, standoff: 0.12, aft: 1, forward: 4 },
      console: { ...AutoMovieArchetypeSpacecraft.BUILD.console, height: 0.92, ahead: 0.08 },
      hatch: { ...AutoMovieArchetypeSpacecraft.BUILD.hatch, swing: 75 },
    },
  });
  readPart(part, (craft) => {
    craft.stands("cabinTop", [0, 0, -1], [0, 1, 0]);
    craft.stands("aftHandrail", [-2.08, 1.5, -3], [1, 0, 0]);
    craft.stands("forwardHandrail", [-2.08, 1.5, 0], [1, 0, 0]);
    craft.stands("controlConsole", [1.7, 0.92, 2.08], [0, 1, 0]);
    craft.stands("boardingWalkway", [0, 0, -5.8]);
    craft.shifts("boardingMouth", { boardingHatch: 75 }, [0, 0, 0]);
    craft.refuses({ boardingHatch: 75.1 });
  });
  const fixture = openPartFixture({ craft: part });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("craft"));
    const bounds = (name: string) => AutoMovieGeometryModel.restExtent(
      scene.parts.filter(({ id }) => id.endsWith(name)),
    );
    assertNear(bounds("body-roof").min.y, 3, "cabin ceiling");
    assertNear(bounds("boardingHatch-leaf").max.y, 2.15, "hatch head");
    assertNear(bounds("body-lintel").min.y, 2.15, "opening");
    assertNear(bounds("body-walkway").min.z, -7.6, "outer step");
  } finally {
    fixture.close();
  }
});
