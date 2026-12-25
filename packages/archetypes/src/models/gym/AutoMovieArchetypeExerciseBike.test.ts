import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeExerciseBike } from "./AutoMovieArchetypeExerciseBike";

/** A bare bike: the same frame with nothing to set and no wheel. */
const { flywheel, saddleSlide, barSlide, ...bare } = GYM_INPUTS.bike;
/** An author's own small bike whose wheel turns beyond the stem. */
const small = {
  saddleHeight: 0.6, handlebarHeight: 0.7, handlebarWidth: 0.36, saddleWidth: 0.2,
  crank: 0.12, bracket: 0.24, reach: 0.3, setback: 0.15, stance: 0.2, grip: 0.025,
  hand: 0.09, pedalWidth: 0.08, pedalDepth: 0.07, pedalThickness: 0.02,
  saddleDepth: 0.22, saddleThickness: 0.05, baseHeight: 0.05, tube: 0.02, crankRadius: 0.012,
  length: 0.95, width: 0.45, mass: 24,
  flywheel: { diameter: 0.3, thickness: 0.03, ahead: 0.48, ratio: 6, mass: 7, stay: 0.012 },
} as const;

describe("AutoMovieArchetypeExerciseBike", (): void => {
  test("stands on its base with every height, reach and weight its author states", (): void => {
    for (const [params, length, width, mass] of [
      // The maker states a floor of 120 x 60 cm.
      [bare, 1.2, 0.6, 61],
      [small, 0.95, 0.45, 24],
    ] as const) {
      const { model, reader, site } = prepareArchetype(AutoMovieArchetypeExerciseBike.create({ ...params }));
      assertNear(archetypeExtent(reader, "z", ["base"]).size, length, "base length");
      assertNear(archetypeExtent(reader, "x", ["base"]).size, width, "base width");
      assertNear(archetypeExtent(reader, "y", ["base"]).low, 0, "floor");
      assertNear(model.properties!.mass, mass, "mass");
      assertNear(site("saddle").y, params.saddleHeight, "saddle");
      assertNear(archetypeExtent(reader, "z", ["seatPost"]).low, -params.setback - params.tube, "seat post");
      for (const [grip, sign] of [["leftGrip", 1], ["rightGrip", -1]] as const) {
        assertNear(site(grip).y, params.handlebarHeight, `${grip} height`);
        assertNear(site(grip).z, params.reach, `${grip} reach`);
        assertNear(site(grip).x, sign * (params.handlebarWidth - params.hand) / 2, `${grip} side`);
      }
      assertNear(site("leftPedal").y, params.bracket + params.crank, "left pedal at rest");
      assertNear(site("rightPedal").y, params.bracket - params.crank, "right pedal at rest");
    }
  });

  test("turns the flywheel with the crank at the ratio of the gear, clear of the arms", (): void => {
    for (const params of [GYM_INPUTS.bike, small]) {
      const { publication, model, reader, affordance, site } = prepareArchetype(
        AutoMovieArchetypeExerciseBike.create({ ...params }),
      );
      const { flywheel: wheel } = params;
      const rig = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "statedRig" }));
      assertNear(affordance("flywheel").radius!, wheel.diameter / 2, "rim");
      const gear = rig?.couplings?.find(({ id }) => id === "flywheelGear");
      assert.ok(gear?.type === "sum");
      assert.deepEqual(gear.terms, [
        { coordinate: { of: "flywheel" }, factor: 1 },
        { coordinate: { of: "crank" }, factor: -wheel.ratio },
      ]);
      assertNear(site("flywheel").z, wheel.ahead, "axle ahead");
      assertNear(site("flywheel").y, params.bracket, "axle height");
      assertNear(model.masses.flywheel!, wheel.mass, "flywheel mass");
      const inner = archetypeExtent(reader, "x", ["stay-left"]);
      const disc = archetypeExtent(reader, "x", ["flywheel"]);
      assertNear(disc.size, wheel.thickness, "thickness");
      assertNear(inner.low - disc.high, wheel.stay, "room between the wheel and its stay");
      assertNear(archetypeExtent(reader, "z", ["stay-left"]).high, Math.max(params.reach, wheel.ahead), "stay");
      assertNear(archetypeExtent(reader, "x", ["crank-left"]).low, params.stance / 2 - params.crankRadius, "arm");
      assertNear(Math.min(0, params.stance / 2 - params.crankRadius - inner.high), 0, "arm clear of the stay");
    }
  });

  test("sets the saddle and the handlebar up and to and fro, and nothing else", (): void => {
    const { reader, site } = prepareArchetype(AutoMovieArchetypeExerciseBike.create({ ...GYM_INPUTS.bike }));
    const { saddleHeight, handlebarHeight, reach } = GYM_INPUTS.bike;
    const rest = site("saddle");
    const set = { saddleRise: [saddleSlide.rise], saddleShift: [-saddleSlide.shift], barRise: [barSlide.rise], barShift: [barSlide.shift] };
    assertNear(site("saddle", set).y, saddleHeight + saddleSlide.rise, "raised saddle");
    assertNear(site("saddle", set).z, rest.z - saddleSlide.shift, "saddle drawn back");
    for (const grip of ["leftGrip", "rightGrip"] as const) {
      assertNear(site(grip, set).y, handlebarHeight + barSlide.rise, `raised ${grip}`);
      assertNear(site(grip, set).z, reach + barSlide.shift, `${grip} pushed forward`);
    }
    for (const pedal of ["leftPedal", "rightPedal", "flywheel"] as const)
      assertNear(site(pedal, set).y, site(pedal).y, `${pedal} stays`);
    // A raised pin still reaches down into its post.
    for (const [pin, post, travel] of [["saddlePin", "seatPost", "saddleRise"], ["barPin", "stem", "barRise"]] as const)
      assertNear(
        Math.min(0, archetypeExtent(reader, "y", [post]).high - archetypeExtent(reader, "y", [pin], { [travel]: set[travel] }).low),
        0, `${pin} in ${post}`,
      );
  });

  test("slides the saddle on a pin of the author's own thickness", (): void => {
    for (const [stated, radius] of [[{}, 0.8 * GYM_INPUTS.bike.tube], [{ pin: 0.015 }, 0.015]] as const) {
      const { reader } = prepareArchetype(AutoMovieArchetypeExerciseBike.create({ ...GYM_INPUTS.bike, ...stated }));
      for (const part of ["saddlePin", "barPin"]) assertNear(archetypeExtent(reader, "z", [part]).size, 2 * radius, part);
    }
  });

  test("reports what would strike, fall off or weigh more than the bike", (): void => {
    const faulty = (params: Partial<AutoMovieArchetypeExerciseBike.IParams>, reason: RegExp) =>
      assertArchetypeFault(AutoMovieArchetypeExerciseBike.create({ ...bare, ...params }), reason);
    faulty({ crank: 0.23 }, /pedal-right enters .* into base/);
    faulty({ length: 0.8 }, /stem reaches .* over the edge of a face of base/);
    faulty({ flywheel: { ...flywheel, diameter: 0.5 } }, /flywheel enters .* into base/);
    faulty({ flywheel: { ...flywheel, ahead: 0.3 } }, /flywheel enters .* into stem/);
    faulty({ flywheel: { ...flywheel, thickness: 0.1 } }, /crank-\w+ enters .* into stay-/);
    faulty({ flywheel: { ...flywheel, mass: 70 } }, /part of the bike's weight/);
    faulty({ saddleSlide: { rise: 0.9 } }, /saddle's pin stays in its post/);
    faulty({ saddleSlide: { shift: 0.14 } }, /end of seatPost .* saddle/);
    faulty({ saddleSlide: { rise: 0.1, shift: 0.14 } }, /end of saddlePin .* saddle/);
    faulty({ saddleSlide: { rise: 0.1 }, pin: 0.03 }, /pin slides inside its post/);
    faulty({ barSlide: { rise: 1.1 } }, /handlebar's pin stays in its post/);
  });
});
