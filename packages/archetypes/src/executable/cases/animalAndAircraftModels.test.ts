import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equid/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { CHAIN_INPUTS } from "./internal/CHAIN_INPUTS";

describe("an aircraft and a helicopter", (): void => {
  test("take Cessna 172S and R44 II dimensions and turn their rotors continuously", (): void => {
    const fixture = openPartFixture({
      aircraft: AutoMovieArchetypeAircraft.part(),
      helicopter: AutoMovieArchetypeHelicopter.part(),
    });
    try {
      const planeExtent = fixture.extent("aircraft");
      assertNear(planeExtent.min.y, 0, "aircraft floor");
      assertNear(planeExtent.max.x - planeExtent.min.x, 11, "aircraft span");
      assertNear(planeExtent.max.y - planeExtent.min.y, 2.72, "aircraft height");
      assertNear(planeExtent.max.z - planeExtent.min.z, 8.28, "aircraft length");
      const planeMass = fixture.weigh("aircraft").mass;
      assert.ok(planeMass >= 744 && planeMass <= 1157, "mass inside 172S band");
      fixture.port("aircraft", "base", { propeller: 7200 });

      const heliExtent = fixture.extent("helicopter");
      assertNear(heliExtent.min.y, 0, "helicopter floor");
      assertNear(heliExtent.max.y - heliExtent.min.y, 3.28, "helicopter height");
      const heliMass = fixture.weigh("helicopter").mass;
      assert.ok(heliMass >= 683 && heliMass <= 1134, "mass inside R44 II band");
      fixture.port("helicopter", "base", { mainRotor: 7200 });
    } finally {
      fixture.close();
    }
  });
});

describe("wild animals' hinges", (): void => {
  test("bend the trout's and the snake's chains and stroke the honey bee's wings within limits", (): void => {
    const fixture = openPartFixture({
      fish: AutoMovieArchetypeFish.part({
        length: CHAIN_INPUTS.fish.length,
        peduncle: CHAIN_INPUTS.fish.peduncle,
        sections: CHAIN_INPUTS.fish.sections,
        caudalSpread: CHAIN_INPUTS.fish.caudalSpread,
        dorsalHeight: CHAIN_INPUTS.fish.dorsalHeight,
        pectoralLength: CHAIN_INPUTS.fish.pectoralLength,
        finThickness: CHAIN_INPUTS.fish.finThickness,
        bend: 45,
      }),
      snake: AutoMovieArchetypeSnake.part({
        length: CHAIN_INPUTS.snake.length,
        headRadius: CHAIN_INPUTS.snake.headRadius,
        radii: CHAIN_INPUTS.snake.radii,
        massKg: CHAIN_INPUTS.snake.mass,
        bend: 90,
      }),
      bee: AutoMovieArchetypeInsect.part({
        length: 0.0125,
        massKg: 0.0001,
      }),
    });
    try {
      assert.ok(fixture.weigh("snake").mass > 0, "snake mass");
      for (const [key, count, bend] of [
        ["fish", 5, 45],
        ["snake", 11, 90],
      ] as const) {
        for (let k = 1; k <= count; ++k) {
          fixture.port(key, "base", { [`segment${k}`]: -bend });
          fixture.port(key, "base", { [`segment${k}`]: bend });
          assert.throws(() => fixture.port(key, "base", { [`segment${k}`]: -bend - 1 }), `${key} segment${k} min`);
          assert.throws(() => fixture.port(key, "base", { [`segment${k}`]: bend + 1 }), `${key} segment${k} max`);
        }
      }

      assertNear(fixture.weigh("bee").mass, 0.0001, "bee mass");
      for (const side of ["left", "right"] as const) {
        fixture.port("bee", "base", { [`${side}Wing`]: -45 });
        fixture.port("bee", "base", { [`${side}Wing`]: 90 });
        assert.throws(() => fixture.port("bee", "base", { [`${side}Wing`]: -46 }), `${side}Wing min`);
        assert.throws(() => fixture.port("bee", "base", { [`${side}Wing`]: 91 }), `${side}Wing max`);
      }
    } finally {
      fixture.close();
    }
  });
});

describe("a grooming brush", (): void => {
  test("stands its bristles on the floor under its wooden back with grip on top and face underneath", (): void => {
    const fixture = openPartFixture({
      own: AutoMovieArchetypeGroomingBrush.part({
        model: "specimen",
        length: 0.12,
        width: 0.06,
        bristle: 0.018,
        backThickness: 0.02,
        massKg: 0.2,
      }),
      tall: AutoMovieArchetypeGroomingBrush.part({
        bristle: 0.03,
        backThickness: 0.02,
        massKg: 0.2,
      }),
    });
    try {
      const ownExtent = fixture.extent("own");
      assertNear(ownExtent.max.z - ownExtent.min.z, 0.12, "own length");
      assertNear(ownExtent.max.x - ownExtent.min.x, 0.06, "own width");
      assertNear(ownExtent.max.y - ownExtent.min.y, 0.038, "own height");
      assertNear(fixture.weigh("own").mass, 0.2, "own mass");

      const tallExtent = fixture.extent("tall");
      assertNear(tallExtent.max.y - tallExtent.min.y, 0.05, "tall total height");
      assertNear(fixture.weigh("tall").mass, 0.2, "tall mass");
      assert.deepEqual([...fixture.sites("tall")].sort(), ["face", "grip"]);
    } finally {
      fixture.close();
    }
  });
});
