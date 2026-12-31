import { AutoMovieGeometryModel, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieModelPart, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeAircraft } from "./air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "./air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft } from "./air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeDragged } from "./land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypePram } from "./land/AutoMovieArchetypePram";
import { AutoMovieArchetypeServiceJack } from "./land/AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeShoppingTrolley } from "./land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeTransitBus } from "./land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeWheelbarrow } from "./land/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeWheelchair } from "./land/AutoMovieArchetypeWheelchair";
import { AutoMovieArchetypeCableCar } from "./rail/AutoMovieArchetypeCableCar";
import { AutoMovieArchetypeRailCarriage } from "./rail/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeBoat } from "./water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe } from "./water/AutoMovieArchetypeCanoe";
import { AutoMovieArchetypeCanoePaddle } from "./water/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeDeck } from "./water/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeKayak } from "./water/AutoMovieArchetypeKayak";
import { AutoMovieArchetypeKayakPaddle } from "./water/AutoMovieArchetypeKayakPaddle";
import { AutoMovieArchetypePullingBoat } from "./water/AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat } from "./water/AutoMovieArchetypeRowboat";
import { AutoMovieArchetypeScenicShip } from "./water/AutoMovieArchetypeScenicShip";

type Point = readonly [number, number, number];

function inspect(
  part: IAutoMoviePartAssembly,
  check: (parts: readonly IAutoMovieModelPart[]) => void,
): void {
  const fixture = openPartFixture({ plain: part, fine: AutoMovieArchetypePart.use(part, { detail: "high" }) });
  try {
    for (const id of ["plain", "fine"])
      check(requireArchetypeFixture(fixture.compiler.parts.appearance(id)).parts);
  } finally {
    fixture.close();
  }
}

/** Read the two end faces in the piece's axes, then place their centres in the vehicle. */
function section(
  parts: readonly IAutoMovieModelPart[],
  name: string,
  from: Point,
  to: Point,
  width: number,
  depth: number,
  axis: "y" | "z" = "y",
): void {
  const matches = parts.filter((part) => part.id.endsWith(name));
  assert.equal(matches.length, 1, name);
  const { transform, geometry } = matches[0]!;
  assert.ok(transform, name);
  const { translation, rotation, scale } = transform;
  const place = AutoMovieGeometryRigidTransform.preparePoint({ position: translation, rotation });
  const { min, max } = AutoMovieGeometryModel.restExtent([{ geometry, transform: null }]);
  const across = axis === "y" ? "z" : "y";
  const size = (key: "x" | "y" | "z") => (max[key] - min[key]) * scale[key];
  assertTriple([size("x"), size(across), size(axis)], [
    width, depth, Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]),
  ], name);
  for (const [end, expected] of [[min, from], [max, to]] as const) {
    const { x, y, z } = place({ x: 0, y: 0, z: 0, [axis]: end[axis] * scale[axis] });
    assertTriple([x, y, z], expected, name);
  }
  // The broad face of a sloped pane must still run across the cabin.
  if (axis === "y" && width !== depth) {
    const { x, y, z } = place({ x: 1, y: 0, z: 0 });
    assertTriple([Math.abs(x - translation.x), y - translation.y, z - translation.z], [1, 0, 0], name);
  }
}

test("vehicle sections join both wing braces and gear legs and keep the windshield across the cabin", () => {
  inspect(AutoMovieArchetypeAircraft.part({
    length: 9, span: 12, height: 3, wingArea: 18,
    build: { propeller: { ...AutoMovieArchetypeAircraft.BUILD.propeller, diameter: 2, clearance: 0.25 } },
  }), (parts) => {
    section(parts, "body-windshield", [0, 1.5, 1.62], [0, 2.16, 0.9], 1.14, 0.006);
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      section(parts, `body-${side}Strut`, [sign * 0.6, 1.032, 0.45], [sign * 3.3, 2.16, 0.45], 0.08, 0.08);
      section(parts, `body-${side}GearLeg`, [sign * 1.305, 0.22, 0], [sign * 0.6, 0.75, 0], 0.06, 0.06);
    }
  });
});

for (const blades of [2, 3])
  test(`vehicle sections keep the nose panels and skid tubes under a rotor of ${blades} blades`, () => {
    const craft = AutoMovieArchetypeHelicopter.part({
      width: 1.6, length: 12, height: 3.4, rotor: 10, tailRotor: 1.6,
      build: { mainRotor: { ...AutoMovieArchetypeHelicopter.BUILD.mainRotor, blades } },
    });
    readPart(craft, (reader) => {
      for (let i = 0; i < blades; i++) {
        const angle = i * 2 * Math.PI / blades;
        reader.stands(`mainBlade${i}Tip`, [5 * Math.cos(angle), 3.25, -5 * Math.sin(angle)]);
      }
    });
    inspect(craft, (parts) => {
      section(parts, "body-belly", [0, 0.51, 1.08], [0, 0.7599, 1.92], 0.64, 0.03);
      section(parts, "body-windshield", [0, 1.5096, 1.92], [0, 2.176, 1.08], 0.64, 0.005);
      for (const [side, sign] of [["left", 1], ["right", -1]] as const)
        for (const [end, z] of [["Front", 1.08], ["Rear", -0.56]] as const)
          section(parts, `body-${side}${end}CrossTube`, [sign * 1.36, 0.04, z], [sign * 0.8, 0.51, z], 0.08, 0.08);
    });
  });

test("vehicle sections close both spacecraft cheeks at two nose widths", () => {
  for (const [width, tip] of [[0.5, 1.1], [0.75, 1.675]] as const)
    inspect(AutoMovieArchetypeSpacecraft.part({
      length: 8, width: 4.6, cabinHeight: 3,
      build: { skin: 0.1, nose: { ...AutoMovieArchetypeSpacecraft.BUILD.nose, length: 0.25, width } },
    }), (parts) => {
      for (const [side, sign] of [["port", 1], ["starboard", -1]] as const)
        section(parts, `body-${side}Cheek`, [sign * 2.25, 1.5, 2], [sign * tip, 1.5, 4], 0.1, 3, "z");
    });
});

test("vehicle sections put the hood lip directly over the pivot partway through folding", () => {
  readPart(AutoMovieArchetypePram.part(), (pram) => pram.omits("hood", "hoodFold"));
  readPart(AutoMovieArchetypePram.part({ hood: { radius: 0.3, cover: 120 } }), (pram) => {
    assertTriple(pram.port("hoodEdge", { hood: 30 }).at, [0, 0.9888, -0.046655], "upright lip");
    assertNear(pram.follows("hoodFold", "hood", 30), 15, "middle gore");
    pram.rejectsDrive({ hoodFold: 15 });
  });
});

test("vehicle sections carry the wheelchair back from the seat drop at its own recline", () => {
  for (const [drop, slope] of [[0, 0], [0.04, 0], [0.04, 0.2]] as const) {
    const chair = AutoMovieArchetypeWheelchair.part({
      seatHeight: 0.5, seatDepth: 0.4, seatWidth: 0.42, backHeight: 0.4, backThickness: 0.04,
      height: 1, gripDiameter: 0.04, gripLength: 0.12, frameTube: 0.02,
      seatTilt: Math.atan(drop / 0.4) * 180 / Math.PI, backAngle: Math.atan(slope) * 180 / Math.PI,
    });
    const rise = 0.4 / Math.hypot(1, slope);
    const up = 0.4 / Math.hypot(0.4, drop);
    readPart(chair, (reader) => reader.stands("seat", [0, 0.5, 0.4], [0, up, -up * drop / 0.4]));
    inspect(chair, (parts) => section(parts, "body-back", [0, 0.5 - drop, 0],
      [0, 0.5 - drop + rise, -slope * rise], 0.42, 0.04));
  }
});

function bounds(parts: readonly IAutoMovieModelPart[], name: string) {
  const selected = parts.filter(({ id }) => id.includes(name));
  assert.ok(selected.length > 0, name);
  return AutoMovieGeometryModel.restExtent(selected);
}

test("vehicle sections carry the plough beam and both handles from the standard", () => {
  for (const length of [2.4, 2.6]) {
    const plough = AutoMovieArchetypeDragged.part({
      kind: "plough", length, height: 0.55, handleHeight: 1.05, handleSpread: 0.74,
      beamRise: 0.4, standardWidth: 0.08, beamDiameter: 0.07, handleDiameter: 0.04,
    });
    inspect(plough, (parts) => {
      section(parts, "body-beam", [0, 0.4, 0], [0, 0.55, length / 2], 0.07, 0.07);
      for (const [side, sign] of [["Left", 1], ["Right", -1]] as const)
        section(parts, "body-handle" + side, [0.04 * sign, 0.4, 0],
          [0.37 * sign, 1.05, -length / 2], 0.04, 0.04);
    });
    readPart(plough, (reader) => {
      reader.stands("coupling", [0, 0.55, length / 2]);
      for (const [side, x] of [["left", 0.37], ["right", -0.37]] as const) {
        reader.stands(side + "Grip", [x, 1.05, -length / 2], [0, 1, 0]);
        assertTriple(reader.port(side + "Grip").along, [0, 0, 1], side);
      }
    });
  }
});

test("vehicle sections connect the jack crank to the grip through a turn and a half", () => {
  const part = AutoMovieArchetypeServiceJack.part({ jackRise: 0.04, jackLift: 0.06, crankReach: 0.13 });
  inspect(part, (parts) => {
    section(parts, "turn-shaft", [0, 0.154, 0.038], [0, 0.154, 0.063], 0.022, 0.022);
    section(parts, "turn-arm", [0, 0.154, 0.063], [0.13, 0.154, 0.063], 0.016, 0.016);
    section(parts, "turn-handle", [0.13, 0.154, 0.063], [0.13, 0.154, 0.146], 0.024, 0.024);
  });
  readPart(part, (jack) => {
    for (const turn of [0, 90, 180, 270, 360, 450, 540]) {
      const angle = turn * Math.PI / 180;
      const hand = jack.port("grip", { turn });
      assertTriple(hand.at, [0.13 * Math.cos(angle), 0.154 + 0.13 * Math.sin(angle), 0.1045], "handle");
      assertTriple(hand.along, [0, 0, 1], "shaft direction");
      assertNear(jack.port("mount", { turn }).at[1], 0.22 + turn / 9000, "saddle");
    }
  });
});

test("vehicle sections keep the trolley basket wires over all four trailing forks", () => {
  for (const [across, along] of [[5, 6], [7, 8]] as const)
    inspect(AutoMovieArchetypeShoppingTrolley.part({
      castor: "mm100", width: 0.6, length: 1, rearGap: 0.2, wire: 0.004,
      handleHeight: 1, wires: { across, along, up: 3 },
    }), (parts) => {
      for (const [name, count] of [["floorAlong", across], ["floorAcross", along]] as const) {
        const wires = parts.filter(({ id }) => id.includes(name));
        assert.equal(wires.length, count);
        const { min, max } = AutoMovieGeometryModel.restExtent(wires);
        assertTriple([min.x, min.y, min.z], [-0.3, 0.625, -0.3], name);
        assertTriple([max.x, max.y, max.z], [0.3, 0.629, 0.5], name);
      }
      for (const [end, pin] of [["front", 0.38], ["rear", -0.18]] as const)
        for (const [side, x] of [["Left", 0.2], ["Right", -0.2]] as const) {
          const fork = end + side + "Swivel-";
          section(parts, fork + "pin", [x - 0.03, 0.05, pin - 0.039], [x + 0.03, 0.05, pin - 0.039], 0.01, 0.01);
          for (const [leg, offset] of [["legLeft", 0.03], ["legRight", -0.03]] as const)
            section(parts, fork + leg, [x + offset, 0.05, pin - 0.039], [x + offset, 0.1175, pin], 0.01, 0.01);
        }
    });
});

test("vehicle sections carry the bus rail and its straps independently of steering", () => {
  const part = AutoMovieArchetypeTransitBus.part({ standingFittings: { straps: 2 } });
  inspect(part, (parts) => {
    checkStays(parts, 0.3, 2.2556, 2.7686, [-2.2, 0.6, 3.4]);
    const rail = bounds(parts, "body-overheadRail");
    assertTriple([rail.min.z, rail.max.z, (rail.max.y + rail.min.y) / 2], [-2.2, 3.4, 2.2556], "bus rail");
  });
  readPart(part, (bus) => {
    for (const wheel of [-200, 0, 200]) {
      assertNear(bus.follows("frontLeftWheel", "wheel", wheel), wheel / 20, "steered wheel");
      assertTriple(bus.port("overheadRail", { wheel }).at, [0.3, 2.2556, 0.6], "rail");
      assertTriple(bus.port("strapGrip1", { wheel }).at, [0.3, 2.0056, -0.8], "rear strap");
      assertTriple(bus.port("strapGrip2", { wheel }).at, [0.3, 2.0056, 2], "front strap");
    }
  });
});

test("vehicle sections keep both wheelbarrow feet on the ground as the tray rises", () => {
  for (const trayHeight of [0.32, 0.37])
    inspect(AutoMovieArchetypeWheelbarrow.part({
      length: 1.6, wheelDiameter: 0.4, frameWidth: 0.3, frameTube: 0.03,
      trayHeight, sheet: 0.002, trayFloorLength: 0.5, trayBehind: 0.3,
    }), (parts) => {
      const tray = bounds(parts.filter(({ id }) => id.endsWith("body-tray")), "body-tray");
      assertTriple([tray.min.z, tray.max.z, tray.min.y], [-0.2, 0.3, trayHeight], "tray underside");
      assertTriple([tray.min.z, tray.max.z, tray.max.y], [-0.2, 0.3, trayHeight + 0.002], "tray floor");
      for (const [side, x] of [["Left", 0.15], ["Right", -0.15]] as const) {
        const { min, max } = bounds(parts, "body-leg" + side);
        assertTriple([min.x, min.y, min.z], [x - 0.015, 0, -0.245], side);
        assertTriple([max.x, max.y, max.z], [x + 0.015, trayHeight - 0.015, -0.215], side);
        const rail = bounds(parts, "body-rail" + side);
        assert.ok(rail.max.y >= max.y && rail.max.y <= trayHeight + 1e-9, side);
        assert.ok(rail.min.z <= -0.23 && rail.max.z >= 0.6, side);
      }
    });
});

test("vehicle sections meet the cable grip and cabin roof at both hanger lengths", () => {
  for (const hangerLength of [1.6, 2]) {
    const car = AutoMovieArchetypeCableCar.part({
      cabinWidth: 2.2, cabinHeight: 2.4, cabinLength: 3, hangerLength, hangerDiameter: 0.1,
      doorWidth: 1.2, wall: 0.06, seatHeight: 0.44, seatDepth: 0.48,
      build: { swing: 30, grip: { width: 2, height: 1.6, depth: 3 } },
    });
    inspect(car, (parts) => {
      section(parts, "hanger-bar", [0, -hangerLength, 0], [0, 0, 0], 0.1, 0.1);
      assertNear(bounds(parts, "hanger-roof").max.y, -hangerLength, "roof");
      assertNear(bounds(parts, "hanger-deck").min.y, -hangerLength - 2.4, "underside");
      const { min, max } = bounds(parts, "body-grip");
      assertTriple([max.x - min.x, max.y - min.y, max.z - min.z], [0.2, 0.16, 0.3], "grip");
    });
    readPart(car, (reader) => {
      const y = -hangerLength - 2.34;
      reader.stands("inside", [0, y, 0]);
      assertTriple(reader.port("inside", { hanger: 30 }).at, [0, y * Math.sqrt(0.75), y / 2], "floor");
    });
  }
});

/** A hollow stay has several sectors. Measure each whole tube at its station. */
function checkStays(
  parts: readonly IAutoMovieModelPart[],
  x: number,
  base: number,
  ceiling: number,
  stations: readonly number[],
): void {
  const pieces = parts.filter(({ id }) => id.includes("body-stay"));
  const groups = stations.map((): IAutoMovieModelPart[] => []);
  for (const piece of pieces) {
    const { min, max } = AutoMovieGeometryModel.restExtent([piece]);
    const index = stations.findIndex((z) => min.z > z - 0.02 && max.z < z + 0.02);
    assert.ok(index >= 0, piece.id);
    groups[index]!.push(piece);
  }
  groups.forEach((group, i) => {
    assert.ok(group.length, `no stay at ${stations[i]}`);
    const { min, max } = AutoMovieGeometryModel.restExtent(group);
    assertTriple([min.y, max.y, (min.z + max.z) / 2], [base, ceiling, stations[i]!], "stay");
    assertNear((min.x + max.x) / 2, x, "aisle");
  });
}

test("vehicle sections suspend each rail carriage strap between two stays reaching the ceiling", () => {
  for (const [straps, pitch, panes] of [[2, 1.5, 28], [2, 1.1, 36], [3, 1.1, 36]] as const) {
    const car = AutoMovieArchetypeRailCarriage.part({
      principal: "rearDoor", standingFittings: { straps },
      build: { window: { ...AutoMovieArchetypeRailCarriage.BUILD.window, pitch } },
    });
    const step = 9 / straps;
    inspect(car, (parts) => {
      assert.equal(parts.filter(({ id }) => id.includes("Windows") && id.includes("body-pane")).length, panes);
      const rail = bounds(parts, "body-overheadRail");
      assertTriple([rail.min.z, rail.max.z, (rail.min.y + rail.max.y) / 2], [-4.5, 4.5, 2.916], "rail");
      checkStays(parts, 0.4426, 2.916, 3.2004, straps === 2 ? [-4.5, 0, 4.5] : [-4.5, -1.5, 1.5, 4.5]);
    });
    readPart(car, (reader) => {
      reader.stands("doorway", [1.6002, 1.016, -7.62]);
      reader.stands("grabRail", [1.1302, 2.1082, -6.7742]);
      for (let i = 0; i < straps; i++)
        reader.stands(`strapGrip${i + 1}`, [0.4426, 2.666, -4.5 + (i + 0.5) * step]);
    });
  }
});

/** Compare the three runs of each gunwale with the hull's four stations. */
function gunwales(
  parts: readonly IAutoMovieModelPart[],
  length: number,
  parallel: number,
  halfBeam: number,
  freeboard: number,
  stern: number,
  endHeight: number,
): void {
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const aft: Point = [sign * halfBeam, freeboard, -parallel / 2];
    const fore: Point = [sign * halfBeam, freeboard, parallel / 2];
    const prefix = "body-" + side;
    section(parts, prefix + "SternRail", [sign * stern, endHeight, -length / 2], aft, 0.04, 0.04);
    section(parts, prefix + "Rail", aft, fore, 0.04, 0.04);
    section(parts, prefix + "BowRail", fore, [sign * 0.02, endHeight, length / 2], 0.04, 0.04);
  }
}

test("vehicle sections run to both raised ends of the unrowed canoe", () => {
  const part = AutoMovieArchetypeCanoe.part({ length: 5, beam: 1, draft: 0.1, depth: 0.4, endHeight: 0.6 });
  inspect(part, (parts) => gunwales(parts, 5, 1.25, 0.5, 0.3, 0.02, 0.5));
  readPart(part, (boat) => {
    boat.stands("gunwale", [0.5, 0.3, 0]);
    boat.omits("leftOarlock", "rightOarlock", "leftOar", "rightOar");
    assert.deepEqual(boat.sites(), ["bow", "gunwale", "inside", "stern", "thwart0", "thwart1"]);
  });
});

test("vehicle sections keep the rowboat locks at midships as both gunwales lengthen", () => {
  for (const length of [4, 5]) {
    const hull = {
      length, beam: 1.2, depth: 0.5, draft: 0.15, mass: 60, transomWidth: 0.6,
      oarLength: 2.6, oarInboard: 0.6, bladeLength: 0.5, bladeWidth: 0.12, bladeClear: 0.1,
    };
    for (const part of [AutoMovieArchetypeBoat.part({ ...hull, kind: "rowboat" }), AutoMovieArchetypeRowboat.part(hull)]) {
      inspect(part, (parts) => gunwales(parts, length, length / 4, 0.6, 0.35, 0.36, 0.35));
      readPart(part, (boat) => {
        for (const [side, sign, y] of [["left", 1, 0.46], ["right", -1, 0.41]] as const)
          for (const sweep of [-70, 0, 70]) {
            const state = { [side + "Oarlock"]: sweep };
            const { at, out } = boat.port(side + "Tip", state);
            // Follow the blade axis back two metres to the pin.
            assertTriple([at[0] - 2 * out[0], at[1] - 2 * out[1], at[2] - 2 * out[2]],
              [sign * 0.6, y, 0], side);
            assertNear(out[2] / Math.hypot(out[0], out[2]), Math.sin(sweep * Math.PI / 180), side);
          }
      });
    }
  }
});

test("vehicle sections hold the pulling boat sweeps over their own gunwales", () => {
  const part = AutoMovieArchetypePullingBoat.part({
    length: 6, beam: 1.8, depth: 0.7, draft: 0.25, mass: 640, transomWidth: 0.6,
    thwarts: 3, thwartRoom: 0.8, thwartBelow: 0.2, oarLength: 3, oarInboard: 0.7,
    bladeLength: 0.5, bladeWidth: 0.12, oarSweep: 50,
  });
  inspect(part, (parts) => gunwales(parts, 6, 3, 0.9, 0.45, 0.54, 0.45));
  readPart(part, (boat) => {
    for (const [side, sign] of [["left", 1], ["right", -1]] as const)
      for (const bench of [0, 1, 2]) {
        const tip = `${side}Tip${bench}`;
        const rest = boat.port(tip);
        const z = rest.at[2];
        assertNear(z - boat.port(side + "Tip1").at[2], 0.8 * (bench - 1), "bench spacing");
        for (const turn of [-50, 50]) {
          const { at, out } = boat.port(tip, { [`${side}Oarlock${bench}`]: turn });
          assertTriple([at[0] - 2.3 * out[0], at[1] - 2.3 * out[1], at[2] - 2.3 * out[2]],
            [sign * 0.9, rest.at[1] - 2.3 * rest.out[1], z], tip);
          assertNear(out[2] / Math.hypot(out[0], out[2]), Math.sin(turn * Math.PI / 180), tip);
        }
      }
  });
});

test("vehicle sections leave the ship gate open when a shorter pitch adds a starboard post", () => {
  for (const [postSpacing, bays] of [[2, 12], [1.99, 13]] as const)
    inspect(AutoMovieArchetypeScenicShip.part({ kind: "squareSail", length: 36, gate: 2, postSpacing }), (parts) => {
      for (const [name, start, end, count] of [
        ["starboardRun", -12, 12, bays], ["portAftRun", -12, -1, 6], ["portForeRun", 1, 12, 6],
      ] as const) {
        const posts = parts.filter(({ id }) => id.includes("body-" + name))
          .map((part) => AutoMovieGeometryModel.restExtent([part]))
          .sort((a, b) => a.min.z - b.min.z);
        assert.equal(posts.length, count + 1, name);
        posts.forEach(({ min, max }, index) => {
          assertNear((min.z + max.z) / 2, start + index * (end - start) / count, name);
        });
      }
    });
});

test("vehicle sections add a guardrail bay beyond three metres and keep both ends flush", () => {
  for (const [length, height, centres] of [
    [3, 1, [-1.4925, 0, 1.4925]], [3.015, 1, [-1.5, -0.5, 0.5, 1.5]],
    [3, 0.9, [-1.4925, 0, 1.4925]],
  ] as const)
    inspect(AutoMovieArchetypeDeck.part({ length, beam: 2, height, guard: height === 1 ? "iso5480" : "specimen" }), (parts) => {
      for (const [side, x] of [["left", 0.97], ["right", -0.97]] as const) {
        const posts = parts.filter(({ id }) => id.includes(`body-${side}Stanchion`))
          .map((part) => AutoMovieGeometryModel.restExtent([part]))
          .sort((a, b) => a.min.z - b.min.z);
        assert.equal(posts.length, centres.length);
        posts.forEach(({ min, max }, i) => {
          assertTriple([min.x, min.y, min.z], [x - 0.03, 0, centres[i]! - 0.0075], side);
          assertTriple([max.x, max.y, max.z], [x + 0.03, height - 0.017, centres[i]! + 0.0075], side);
        });
        const rails = parts.filter(({ id }) => id.includes(`body-${side}Rail`))
          .map((part) => AutoMovieGeometryModel.restExtent([part]))
          .sort((a, b) => a.min.y - b.min.y);
        assert.equal(rails.length, 2);
        rails.forEach(({ min, max }, i) => {
          const bottom = 0.23 + i * (height - 0.264) / 2;
          assertTriple([min.y, min.z, max.z], [bottom, -length / 2, length / 2], side);
        });
      }
    });
});

test("vehicle sections join the canoe blade to the centre of the cross grip at two lengths", () => {
  for (const [length, root, crown] of [[1.6, -0.3, 0.78], [1.8, -0.4, 0.88]] as const) {
    const paddle = AutoMovieArchetypeCanoePaddle.part({
      length, bladeLength: 0.5, topGripDiameter: 0.04, topGripLength: 0.14, shaftDiameter: 0.032,
    });
    inspect(paddle, (parts) => {
      section(parts, "body-shaft", [root, 0, 0], [crown, 0, 0], 0.032, 0.032);
      section(parts, "body-topGrip", [crown, 0, -0.07], [crown, 0, 0.07], 0.04, 0.04);
      assertNear(bounds(parts, "body-blade").max.x, root, "blade shoulder");
    });
    readPart(paddle, (reader) => {
      reader.stands("grip", [crown, 0, 0], [1, 0, 0]);
      reader.stands("shaft", [0.24, 0, 0]);
      reader.stands("tip", [-length / 2, 0, 0]);
    });
  }
});

test("vehicle sections meet under the ferrule as the kayak paddle feathers", () => {
  for (const [ferruleLength, middle] of [[0.2, 0.35], [0.4, 0.4]] as const) {
    const paddle = AutoMovieArchetypeKayakPaddle.part({
      length: 2.2, bladeLength: 0.5, ferruleLength, featherTurn: 45, shaftDiameter: 0.03,
      gripSpacing: 0.6, gripLength: 0.15,
    });
    inspect(paddle, (parts) => {
      section(parts, "body-shaft", [0, 0, 0], [0.6, 0, 0], 0.03, 0.03);
      section(parts, "feather-shaft", [0, 0, 0], [-0.6, 0, 0], 0.03, 0.03);
      const { min, max } = bounds(parts, "body-ferrule");
      assertNear(min.x, -ferruleLength / 2, "right end of sleeve");
      assertNear(max.x, ferruleLength / 2, "left end of sleeve");
    });
    readPart(paddle, (reader) => {
      for (const feather of [-45, 0, 45]) {
        const state = { feather };
        for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
          assertTriple(reader.port(side + "ShaftGrip", state).at, [sign * middle, 0, 0], side);
          assertTriple(reader.port(side + "Tip", state).at, [sign * 1.1, 0, 0], side);
        }
        const angle = feather * Math.PI / 180;
        assertTriple(reader.port("rightTip", state).along, [0, Math.sin(angle), Math.cos(angle)], "edge");
      }
    });
  }
});

test("vehicle sections retain the kayak cockpit and raised keel ends at two hull sizes", () => {
  for (const [params, half, side, rim, opening, shoulder] of [
    [{}, 1.83, 0.37, 0.19, 0.28, 0.5655],
    [{
      length: 4.3, beam: 0.6, depth: 0.31, cockpitLength: 0.95, cockpitWidth: 0.42,
      seatAstern: 0.12, footAhead: 0.55, plateWidth: 0.09, plateHeight: 0.18, mass: 24,
    }, 2.15, 0.3, 0.17, 0.21, 0.3705],
  ] as const) {
    const { model } = prepareArchetype(AutoMovieArchetypeKayak.create(params, 7));
    const points = (label: string) => model.parts
      .filter(({ name }) => name === label)
      .flatMap(({ id }) => model.cells.get(id)!.points);
    const shell = points("side");
    assertNear(Math.max(...shell.map(({ x }) => x)), side, "left chine");
    assertNear(Math.min(...shell.map(({ x }) => x)), -side, "right chine");
    for (const [end, lift] of [[-half, 0.06], [half, 0.05]] as const) {
      const section = shell.filter(({ z }) => Math.abs(z - end) <= 1e-9);
      assertNear(Math.min(...section.map(({ y }) => y)), rim - lift, "raised keel");
    }
    for (const [deck, x] of [["deck-left", opening], ["deck-right", -opening]] as const)
      for (const station of [-shoulder, shoulder])
        assert.ok(points(deck).some((p) =>
          Math.abs(p.x - x) <= 1e-9 && Math.abs(p.y - rim) <= 1e-9 && Math.abs(p.z - station) <= 1e-9,
        ), `${deck} cockpit edge at ${station} m`);
  }
});

test("vehicle sections keep the kayak back on the seat as the foot plates tilt", () => {
  for (const [recline, plateTilt] of [[0, 0], [30, 0], [30, 60]] as const) {
    const kayak = AutoMovieArchetypeKayak.part({
      length: 4, beam: 0.8, depth: 0.36, draft: 0.16, coaming: 0.02,
      seatDepth: 0.4, seatWidth: 0.4, seatAstern: 0.35, seatHeight: 0.1, backHeight: 0.18,
      footSpacing: 0.28, footHeight: 0.14, footAhead: 0.6, footTravel: 0.15, plateTilt,
      build: {
        back: { ...AutoMovieArchetypeKayak.BUILD.back, sunk: 0.02, behind: 0.5, wide: 0.8, thick: 0.04, recline },
        brace: { ...AutoMovieArchetypeKayak.BUILD.brace, thick: 0.04 },
      },
    });
    const a = recline * Math.PI / 180;
    inspect(kayak, (parts) => section(parts, "body-seatBack", [0, -0.08, -0.55],
      [0, -0.08 + 0.2 * Math.cos(a), -0.55 - 0.2 * Math.sin(a)], 0.32, 0.04));
    readPart(kayak, (reader) => {
      const b = plateTilt * Math.PI / 180;
      for (const [side, x] of [["left", 0.14], ["right", -0.14]] as const)
        reader.stands(side + "Foot", [x, -0.02 + 0.02 * Math.cos(b), 0.6 - 0.02 * Math.sin(b)],
          [0, Math.cos(b), -Math.sin(b)]);
    });
  }
});
