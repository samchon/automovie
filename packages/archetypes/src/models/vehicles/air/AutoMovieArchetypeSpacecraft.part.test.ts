import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { shiftPartPort } from "../../../internal/test/archetypes/shiftPartPort";
import { AutoMovieArchetypeSpacecraft } from "./AutoMovieArchetypeSpacecraft";

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

const aboard = (
  parts: Readonly<Record<string, IAutoMoviePartAssembly>>,
  read: (fixture: IPartFixture) => void,
): void => {
  const fixture: IPartFixture = openPartFixture(parts);
  try {
    read(fixture);
  } finally {
    fixture.close();
  }
};

test("swings a spacecraft's hatch out of its mouth", (): void =>
  // The middles of the ranges: 7.5 m long with a hatch 1.425 m wide.
  aboard({ craft: AutoMovieArchetypeSpacecraft.part() }, (fixture) => {
    const at = (port: string, boardingHatch: number): IPartFixture.Triple =>
      fixture.port("craft", port, { boardingHatch }).at;
    assertTriple(at("hatchEdge", 0), [0.7125, 0, -3.75], "shut");
    assertTriple(at("hatchEdge", 90), [-0.7125, 0, -3.75 - 1.425], "open");
    assertTriple(at("boardingMouth", 90), [0, 0, -3.75], "mouth");
    // The grip, 0.112 m behind the wall and 1.275 m from the hinge, faces -Z shut and -X open.
    assertTriple(at("boardingGrip", 90), [-0.7125 - 0.112, 1.03, -3.75 - 1.275], "grip");
    assertTriple(
      fixture.port("craft", "boardingGrip", { boardingHatch: 90 }).out,
      [-1, 0, 0],
      "out of the leaf",
    );
  }));

test("tilts a spacecraft's stick and slides its thrust lever", (): void =>
  aboard({ craft: AutoMovieArchetypeSpacecraft.part() }, (fixture) => {
    const shift = (
      port: string,
      state: Readonly<Record<string, number>>,
      expected: IPartFixture.Triple,
    ): void =>
      assertTriple(
        shiftPartPort(fixture, "craft", port, state),
        expected,
        `${port} at ${JSON.stringify(state)}`,
      );
    // The grip's middle stands 0.09 m over the foot of the stick.
    for (const tilt of [15, -15]) {
      const drop: number = 0.09 * (cosine(tilt) - 1);
      shift("attitudeGrip", { attitudePitch: tilt }, [0, drop, 0.09 * sine(tilt)]);
      shift("attitudeGrip", { attitudeRoll: tilt }, [0.09 * sine(tilt), drop, 0]);
      shift("thrustGrip", { attitudePitch: tilt }, [0, 0, 0]);
    }
    // The roll rides the pitch: its lean to the side is laid ahead with the stick.
    shift("attitudeGrip", { attitudePitch: 15, attitudeRoll: 15 }, [
      0.09 * sine(15),
      0.09 * (cosine(15) * cosine(15) - 1),
      0.09 * cosine(15) * sine(15),
    ]);
    for (const slide of [0.06, -0.06]) shift("thrustGrip", { thrust: slide }, [0, 0, slide]);
    for (const [control, value] of [
      ["boardingHatch", 91],
      ["boardingHatch", -1],
      ["attitudePitch", 16],
      ["thrust", -0.07],
    ] as const)
      assert.throws(
        () => fixture.port("craft", "base", { [control]: value }),
        `${control} ${value}`,
      );
  }));

test("takes each end of a spacecraft's ranges without moving its other sizes", (): void =>
  aboard(
    {
      narrow: AutoMovieArchetypeSpacecraft.part({ hatchWidth: 1.25 }),
      wide: AutoMovieArchetypeSpacecraft.part({ hatchWidth: 1.6 }),
      short: AutoMovieArchetypeSpacecraft.part({ length: 6 }),
      long: AutoMovieArchetypeSpacecraft.part({ length: 9 }),
    },
    (fixture) => {
      assertTriple(fixture.port("narrow", "hatchEdge").at, [0.625, 0, -3.75], "narrow");
      assertTriple(fixture.port("wide", "hatchEdge").at, [0.8, 0, -3.75], "wide");
      assertTriple(fixture.port("short", "hatchEdge").at, [0.7125, 0, -3], "short");
      assertTriple(fixture.port("long", "hatchEdge").at, [0.7125, 0, -4.5], "long");
      // The seat keeps 0.6 m from the wall of a cabin 4.2 m wide.
      for (const id of ["narrow", "wide", "short", "long"])
        assert.ok(Math.abs(fixture.port(id, "crewSeat").at[0] - 1.5) <= 1e-6, id);
    },
  ));

test("adds a spacecraft's walkway and engine bells only where they are asked for", (): void =>
  aboard(
    {
      docked: AutoMovieArchetypeSpacecraft.part(),
      bare: AutoMovieArchetypeSpacecraft.part({ walkway: false }),
      driven: AutoMovieArchetypeSpacecraft.part({ walkway: false, engines: true }),
    },
    (fixture) => {
      // The walkway reaches 3 m behind the hatch, the bells 0.5 m, the grip of the hatch 0.128 m.
      for (const [id, reach] of [
        ["docked", 3],
        ["bare", 0.128],
        ["driven", 0.5],
      ] as const)
        assert.ok(
          Math.abs(fixture.extent(id).min.z + 3.75 + reach) <= 1e-6,
          `${id} reaches ${fixture.extent(id).min.z}`,
        );
      assertTriple(fixture.port("docked", "boardingWalkway").at, [0, 0, -5.25], "walkway");
      assert.throws(() => fixture.port("bare", "boardingWalkway"));
    },
  ));
