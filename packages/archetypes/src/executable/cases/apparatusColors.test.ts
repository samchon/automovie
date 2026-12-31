import type { IAutoMovieCompilerReference, IAutoMovieModelDeclaration, IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import * as templates from "../../templates";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBalanceBeam } from "../../internal/models/gym/AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeBalancePole } from "../../internal/models/gym/AutoMovieArchetypeBalancePole";
import { AutoMovieArchetypeBarbell } from "../../internal/models/gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeBench } from "../../internal/models/gym/AutoMovieArchetypeBench";
import { AutoMovieArchetypeCableMachine } from "../../internal/models/gym/AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeClimbingRope } from "../../internal/models/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeCurlBar } from "../../internal/models/gym/AutoMovieArchetypeCurlBar";
import { AutoMovieArchetypeDumbbell } from "../../internal/models/gym/AutoMovieArchetypeDumbbell";
import { AutoMovieArchetypeExerciseBike } from "../../internal/models/gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeHeavyBag } from "../../internal/models/gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeKettlebell } from "../../internal/models/gym/AutoMovieArchetypeKettlebell";
import { AutoMovieArchetypeLandmine } from "../../internal/models/gym/AutoMovieArchetypeLandmine";
import { AutoMovieArchetypeParallelBars } from "../../internal/models/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePlyoBox } from "../../internal/models/gym/AutoMovieArchetypePlyoBox";
import { AutoMovieArchetypeRing } from "../../internal/models/gym/AutoMovieArchetypeRing";
import { AutoMovieArchetypeSled } from "../../internal/models/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeSpringboard } from "../../internal/models/gym/AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeStillRings } from "../../internal/models/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeStilt } from "../../internal/models/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeSuspensionTrainer } from "../../internal/models/gym/AutoMovieArchetypeSuspensionTrainer";
import { AutoMovieArchetypeTrapBar } from "../../internal/models/gym/AutoMovieArchetypeTrapBar";
import { AutoMovieArchetypeWeightPlate } from "../../internal/models/gym/AutoMovieArchetypeWeightPlate";
import { AutoMovieArchetypeWoodenDummy } from "../../internal/models/gym/AutoMovieArchetypeWoodenDummy";
import { AutoMovieArchetypeWristRoller } from "../../internal/models/gym/AutoMovieArchetypeWristRoller";
import { AutoMovieArchetypeBroom } from "../../internal/models/props/tool/AutoMovieArchetypeBroom";
import { AutoMovieArchetypeCraftTool } from "../../internal/models/props/tool/AutoMovieArchetypeCraftTool";
import { AutoMovieArchetypeFishingRod } from "../../internal/models/props/tool/AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeHandSaw } from "../../internal/models/props/tool/AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeMop } from "../../internal/models/props/tool/AutoMovieArchetypeMop";
import { AutoMovieArchetypeScrewdriver } from "../../internal/models/props/tool/AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeShavingRazor } from "../../internal/models/props/tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeShovel } from "../../internal/models/props/tool/AutoMovieArchetypeShovel";
import { AutoMovieArchetypeSpinningRod } from "../../internal/models/props/tool/AutoMovieArchetypeSpinningRod";
import { AutoMovieArchetypeShuttlecock } from "../../internal/models/sport/ball/AutoMovieArchetypeShuttlecock";
import { AutoMovieArchetypeBowlingLane } from "../../internal/models/sport/court/AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable } from "../../internal/models/sport/court/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt } from "../../internal/models/sport/court/AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeSquashCourt } from "../../internal/models/sport/court/AutoMovieArchetypeSquashCourt";
import { AutoMovieArchetypeTableTennisTable } from "../../internal/models/sport/court/AutoMovieArchetypeTableTennisTable";
import { AutoMovieArchetypeBall } from "../../internal/models/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeCricketBat } from "../../internal/models/sport/equipment/AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeCue } from "../../internal/models/sport/equipment/AutoMovieArchetypeCue";
import { AutoMovieArchetypeFieldHockeyStick } from "../../internal/models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeGlove } from "../../internal/models/sport/equipment/AutoMovieArchetypeGlove";
import { AutoMovieArchetypeHammerThrow } from "../../internal/models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { AutoMovieArchetypeHighJump } from "../../internal/models/sport/equipment/AutoMovieArchetypeHighJump";
import { AutoMovieArchetypeIceHockeyStick } from "../../internal/models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeJavelin } from "../../internal/models/sport/equipment/AutoMovieArchetypeJavelin";
import { AutoMovieArchetypePogoStick } from "../../internal/models/sport/equipment/AutoMovieArchetypePogoStick";
import { AutoMovieArchetypeRelayBaton } from "../../internal/models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { AutoMovieArchetypeSki } from "../../internal/models/sport/equipment/AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard } from "../../internal/models/sport/equipment/AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeSurfboard } from "../../internal/models/sport/equipment/AutoMovieArchetypeSurfboard";
import { AutoMovieArchetypeTransitionRack } from "../../internal/models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { AutoMovieArchetypeWaterPoloBall } from "../../internal/models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { AutoMovieArchetypeHurdle } from "../../internal/models/sport/field/AutoMovieArchetypeHurdle";
import { AutoMovieArchetypeJumpPit } from "../../internal/models/sport/field/AutoMovieArchetypeJumpPit";
import { AutoMovieArchetypeRaceRail } from "../../internal/models/sport/field/AutoMovieArchetypeRaceRail";
import { AutoMovieArchetypeStartingGate } from "../../internal/models/sport/field/AutoMovieArchetypeStartingGate";
import { AutoMovieArchetypeHandgun } from "../../internal/models/weapons/AutoMovieArchetypeHandgun";
import { AutoMovieArchetypeLongGun } from "../../internal/models/weapons/AutoMovieArchetypeLongGun";
import { AutoMovieArchetypePell } from "../../internal/models/weapons/AutoMovieArchetypePell";
import { AutoMovieArchetypeStagePercussionRifle } from "../../internal/models/weapons/AutoMovieArchetypeStagePercussionRifle";
import { AutoMovieArchetypeWeaponLoop } from "../../internal/models/weapons/AutoMovieArchetypeWeaponLoop";
import { BLADE_PROP_INPUTS } from "./internal/BLADE_PROP_INPUTS";
import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { COSTUME_INPUTS } from "./internal/COSTUME_INPUTS";
import { FIREARM_SIEGE_INPUTS } from "./internal/FIREARM_SIEGE_INPUTS";
import { FISHING_INPUTS } from "./internal/FISHING_INPUTS";
import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "./internal/OWN_LONG_TOOL_INPUTS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

function collectColors(
  part: IAutoMoviePart | IAutoMovieCompilerReference<"part-model">,
  out: [string, string | undefined][] = [],
  prefix = "",
): [string, string | undefined][] {
  if (!("type" in part)) return out;
  if (part.type === "leaf") {
    out.push([prefix, part.element.color]);
    return out;
  }
  if (part.type !== "assembly") return out;
  for (const [key, use] of Object.entries(part.uses)) {
    collectColors(use.part, out, prefix ? `${prefix}/${key}` : key);
  }
  if (part.webs !== undefined) {
    for (const [key, web] of Object.entries(part.webs)) {
      out.push([prefix ? `${prefix}/${key}` : key, web.color]);
    }
  }
  return out;
}

const painted = (part: IAutoMoviePart): Set<string | undefined> =>
  new Set(collectColors(part).map(([, color]) => color));

describe("colors of sport and gym apparatus", () => {
  const made: Readonly<Record<string, IAutoMoviePart>> = {
    balanceBeam: templates.AutoMovieArchetypeBalanceBeam.part({
      massKg: GYM_INPUTS.balanceBeam.mass,
      colors: all(templates.AutoMovieArchetypeBalanceBeam.COLORS),
    }),
    bowlingPin: templates.AutoMovieArchetypeBowlingPin.part({
      colors: all(templates.AutoMovieArchetypeBowlingPin.COLORS),
    }),
    cableMachine: templates.AutoMovieArchetypeCableMachine.part({
      colors: all(templates.AutoMovieArchetypeCableMachine.COLORS),
    }),
    footballGoal: templates.AutoMovieArchetypeFieldGoal.part({
      kind: "footballGoal",
      massKg: SPORT_INPUTS.footballGoal.mass,
      colors: { frame: OWN, stay: OWN, net: OWN },
    }),
    golfClub: templates.AutoMovieArchetypeGolfClub.part({
      kind: "driver",
      colors: all(templates.AutoMovieArchetypeGolfClub.COLORS),
    }),
    kendoMen: templates.AutoMovieArchetypeKendoMen.part({
      colors: all(templates.AutoMovieArchetypeKendoMen.COLORS),
    }),
    snowboard: templates.AutoMovieArchetypeSnowboard.part({
      colors: all(templates.AutoMovieArchetypeSnowboard.COLORS),
    }),
    springboard: templates.AutoMovieArchetypeSpringboard.part({
      massKg: GYM_INPUTS.springboard.mass,
      colors: all(templates.AutoMovieArchetypeSpringboard.COLORS),
    }),
    throwingCircle: templates.AutoMovieArchetypeThrowingCircle.part({
      event: "shot",
      massKg: SPORT_INPUTS.throwingCircle.mass,
      lineHeight: SPORT_INPUTS.throwingCircle.lineHeight,
      colors: all(templates.AutoMovieArchetypeThrowingCircle.COLORS),
    }),
  };
  for (const [name, part] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual([...painted(part)], [OWN]);
    });

  test("what an author leaves out keeps its authored color", () => {
    const { COLORS } = templates.AutoMovieArchetypeTrapBar;
    const bar = painted(templates.AutoMovieArchetypeTrapBar.part({ colors: { frame: OWN } }));
    assert.ok(bar.has(OWN) && bar.has(COLORS.sleeves) && !bar.has(COLORS.frame));
    const press = painted(templates.AutoMovieArchetypeLegPress.part({ colors: { pads: OWN } }));
    assert.ok(press.has(OWN) && press.has(templates.AutoMovieArchetypeLegPress.COLORS.frame));
  });

  test("the kind of a golf club colors its head until its author does", () => {
    const head = (colors?: { head: string }): string | undefined =>
      collectColors(templates.AutoMovieArchetypeGolfClub.part({ kind: "driver", colors })).find(([id]) =>
        id.endsWith("head"),
      )?.[1];
    assert.equal(head(), "#2c2f33");
    assert.equal(head({ head: OWN }), OWN);
  });
});

describe("published equipment finishes", () => {
  const models: Readonly<Record<string, () => IAutoMovieModelDeclaration>> = {
    BalanceBeam: () => AutoMovieArchetypeBalanceBeam.create({
      ...GYM_INPUTS.balanceBeam,
      colors: all(AutoMovieArchetypeBalanceBeam.COLORS),
    }, 1),
    BalancePole: () => AutoMovieArchetypeBalancePole.create({
      ...GYM_INPUTS.balancePole,
      colors: all(AutoMovieArchetypeBalancePole.COLORS),
    }, 1),
    Ball: () => AutoMovieArchetypeBall.create({
      kind: "basketball",
      color: OWN,
    }, 1),
    Barbell: () => AutoMovieArchetypeBarbell.create({
      ...GYM_INPUTS.barbell, kind: "mens", load: 60, stack: 0.13, disc: 0.45,
      colors: all(AutoMovieArchetypeBarbell.COLORS),
    }),
    Bench: () => AutoMovieArchetypeBench.create({
      ...GYM_INPUTS.adjustableBench,
      colors: all(AutoMovieArchetypeBench.COLORS),
    }),
    BowlingLane: () => AutoMovieArchetypeBowlingLane.create({
      ...SPORT_INPUTS.bowlingLane,
      colors: all(AutoMovieArchetypeBowlingLane.COLORS),
    }, 3),
    Broom: () => AutoMovieArchetypeBroom.create({
      ...OWN_LONG_TOOL_INPUTS.broom,
      colors: all(AutoMovieArchetypeBroom.COLORS),
    }),
    CableMachine: () => AutoMovieArchetypeCableMachine.create({
      ...GYM_INPUTS.cableMachine.pulldown,
      colors: all(AutoMovieArchetypeCableMachine.COLORS),
    }),
    ClimbingRope: () => AutoMovieArchetypeClimbingRope.create({
      ...GYM_INPUTS.climbingRope,
      colors: all(AutoMovieArchetypeClimbingRope.COLORS),
    }, 1),
    CraftTool: () => AutoMovieArchetypeCraftTool.create({
      kind: "paintbrush",
      colors: { shaft: OWN, loop: OWN, ferrule: OWN, hairs: OWN, knob: OWN, cork: OWN },
    }),
    CricketBat: () => AutoMovieArchetypeCricketBat.create({
      ...SPORT_INPUTS.cricketBat,
      colors: all(AutoMovieArchetypeCricketBat.COLORS),
    }, 3),
    Cue: () => AutoMovieArchetypeCue.create({
      colors: all(AutoMovieArchetypeCue.COLORS),
    }, 1),
    CueTable: () => AutoMovieArchetypeCueTable.create({
      ...SPORT_INPUTS.cueTable,
      colors: all(AutoMovieArchetypeCueTable.COLORS),
    }, 3),
    CurlBar: () => AutoMovieArchetypeCurlBar.create({
      ...GYM_INPUTS.curlBar,
      colors: all(AutoMovieArchetypeCurlBar.COLORS),
    }),
    Dumbbell: () => AutoMovieArchetypeDumbbell.create({
      ...GYM_INPUTS.dumbbell,
      colors: all(AutoMovieArchetypeDumbbell.COLORS),
    }),
    ExerciseBike: () => AutoMovieArchetypeExerciseBike.create({
      ...GYM_INPUTS.bike,
      colors: all(AutoMovieArchetypeExerciseBike.COLORS),
    }, 1),
    FieldHockeyStick: () => AutoMovieArchetypeFieldHockeyStick.create({
      ...SPORT_INPUTS.fieldHockey,
      colors: all(AutoMovieArchetypeFieldHockeyStick.COLORS),
    }, 3),
    FishingRod: () => AutoMovieArchetypeFishingRod.create({
      ...OWN_LONG_TOOL_INPUTS.fishingRod,
      colors: all(AutoMovieArchetypeFishingRod.COLORS),
    }),
    Glove: () => AutoMovieArchetypeGlove.create({
      kind: "fielder", ...SPORT_INPUTS.fielder,
      colors: all(AutoMovieArchetypeGlove.COLORS),
    }, 1),
    HammerThrow: () => AutoMovieArchetypeHammerThrow.create({
      ...SPORT_INPUTS.hammerThrow, kind: "men",
      colors: all(AutoMovieArchetypeHammerThrow.COLORS),
    }, 3),
    HandSaw: () => AutoMovieArchetypeHandSaw.create({
      ...TOOL_INPUTS.saw, teeth: 40,
      colors: all(AutoMovieArchetypeHandSaw.COLORS),
    }, 1),
    Handgun: () => AutoMovieArchetypeHandgun.create({
      ...FIREARM_SIEGE_INPUTS.handgun.fullSize, loaded: true, load: 0.2,
      colors: all(AutoMovieArchetypeHandgun.COLORS),
    }, 1),
    HeavyBag: () => AutoMovieArchetypeHeavyBag.create({
      ...GYM_INPUTS.heavyBag,
      colors: all(AutoMovieArchetypeHeavyBag.COLORS),
    }, 1),
    HighJump: () => AutoMovieArchetypeHighJump.create({
      ...SPORT_INPUTS.highJump, kind: "highJump",
      colors: { upright: OWN, bar: OWN, end: OWN, box: OWN },
    }, 1),
    Hurdle: () => AutoMovieArchetypeHurdle.create({
      ...SPORT_INPUTS.hurdle, kind: "men110",
      colors: { foot: OWN, upright: OWN, weight: OWN, bar: OWN },
    }, 1),
    IceHockeyStick: () => AutoMovieArchetypeIceHockeyStick.create({
      ...SPORT_INPUTS.iceHockey,
      colors: all(AutoMovieArchetypeIceHockeyStick.COLORS),
    }, 3),
    Javelin: () => AutoMovieArchetypeJavelin.create({
      ...SPORT_INPUTS.javelin, kind: "men",
      colors: all(AutoMovieArchetypeJavelin.COLORS),
    }, 2),
    JumpPit: () => AutoMovieArchetypeJumpPit.create({
      ...SPORT_INPUTS.jumpPit, kind: "longJump",
      colors: { board: OWN, sand: OWN },
    }, 1),
    Kettlebell: () => AutoMovieArchetypeKettlebell.create({
      ...GYM_INPUTS.kettlebell,
      colors: all(AutoMovieArchetypeKettlebell.COLORS),
    }),
    Landmine: () => AutoMovieArchetypeLandmine.create({
      ...GYM_INPUTS.landmine,
      colors: all(AutoMovieArchetypeLandmine.COLORS),
    }),
    LongGun: () => AutoMovieArchetypeLongGun.create({
      ...FIREARM_SIEGE_INPUTS.longGun.musket,
      colors: all(AutoMovieArchetypeLongGun.COLORS),
    }, 1),
    Mop: () => AutoMovieArchetypeMop.create({
      ...OWN_LONG_TOOL_INPUTS.mop,
      colors: all(AutoMovieArchetypeMop.COLORS),
    }),
    PadelCourt: () => AutoMovieArchetypePadelCourt.create({
      ...SPORT_INPUTS.padelCourt,
      colors: all(AutoMovieArchetypePadelCourt.COLORS),
    }, 1),
    ParallelBars: () => AutoMovieArchetypeParallelBars.create({
      ...GYM_INPUTS.parallel.parallelBars,
      colors: all(AutoMovieArchetypeParallelBars.COLORS),
    }, 1),
    Pell: () => AutoMovieArchetypePell.create({
      ...BLADE_PROP_INPUTS.pell,
      colors: all(AutoMovieArchetypePell.COLORS),
    }, 1),
    PlyoBox: () => AutoMovieArchetypePlyoBox.create({
      ...GYM_INPUTS.plyo,
      colors: all(AutoMovieArchetypePlyoBox.COLORS),
    }, 1),
    PogoStick: () => AutoMovieArchetypePogoStick.create({
      ...AutoMovieArchetypePogoStick.REFERENCE,
      colors: all(AutoMovieArchetypePogoStick.COLORS),
    }),
    RaceRail: () => AutoMovieArchetypeRaceRail.create({
      radius: 150, height: 1.05, post: 0.045, spacing: 8, mass: 20,
      colors: { rail: OWN },
    }, 2),
    RelayBaton: () => AutoMovieArchetypeRelayBaton.create({
      ...SPORT_INPUTS.relayBaton,
      color: OWN,
    }, 4),
    Ring: () => AutoMovieArchetypeRing.create({
      ...GYM_INPUTS.ring,
      colors: all(AutoMovieArchetypeRing.COLORS),
    }, 1),
    Screwdriver: () => AutoMovieArchetypeScrewdriver.create({
      ...TOOL_INPUTS.screwdriver,
      colors: all(AutoMovieArchetypeScrewdriver.COLORS),
    }, 1),
    ShavingRazor: () => AutoMovieArchetypeShavingRazor.create({
      ...CARE_INPUTS.razor, model: "gilletteMach3", blades: 4,
      colors: all(AutoMovieArchetypeShavingRazor.COLORS),
    }, 1),
    Shovel: () => AutoMovieArchetypeShovel.create({
      ...OWN_LONG_TOOL_INPUTS.shovel,
      colors: all(AutoMovieArchetypeShovel.COLORS),
    }),
    Shuttlecock: () => AutoMovieArchetypeShuttlecock.create({
      ...SPORT_INPUTS.shuttlecock,
      colors: { cork: OWN, quill: OWN, vane: OWN },
    }, 7),
    Ski: () => AutoMovieArchetypeSki.create({
      size: "163cm",
      colors: all(AutoMovieArchetypeSki.COLORS),
    }, 1),
    Sled: () => AutoMovieArchetypeSled.create({
      ...GYM_INPUTS.sled,
      colors: all(AutoMovieArchetypeSled.COLORS),
    }, 1),
    Snowboard: () => AutoMovieArchetypeSnowboard.create({
      ...SPORT_INPUTS.snowboard,
      colors: all(AutoMovieArchetypeSnowboard.COLORS),
    }, 1),
    SpinningRod: () => AutoMovieArchetypeSpinningRod.create({
      ...FISHING_INPUTS.rod,
      colors: all(AutoMovieArchetypeSpinningRod.COLORS),
    }),
    Springboard: () => AutoMovieArchetypeSpringboard.create({
      ...GYM_INPUTS.springboard,
      colors: all(AutoMovieArchetypeSpringboard.COLORS),
    }, 1),
    SquashCourt: () => AutoMovieArchetypeSquashCourt.create({
      ...SPORT_INPUTS.squashCourt,
      colors: all(AutoMovieArchetypeSquashCourt.COLORS),
    }, 1),
    StagePercussionRifle: () => AutoMovieArchetypeStagePercussionRifle.create({
      colors: all(AutoMovieArchetypeStagePercussionRifle.COLORS),
    }),
    StartingGate: () => AutoMovieArchetypeStartingGate.create({
      ...SPORT_INPUTS.startingGate, stalls: 2,
      colors: { frame: OWN, door: OWN, partition: OWN },
    }, 8),
    StillRings: () => AutoMovieArchetypeStillRings.create({
      ...GYM_INPUTS.rings,
      colors: all(AutoMovieArchetypeStillRings.COLORS),
    }, 1),
    Stilt: () => AutoMovieArchetypeStilt.create({
      ...GYM_INPUTS.stilt,
      colors: all(AutoMovieArchetypeStilt.COLORS),
    }, 1),
    Surfboard: () => AutoMovieArchetypeSurfboard.create({
      ...SPORT_INPUTS.surfboard, fins: "side",
      colors: all(AutoMovieArchetypeSurfboard.COLORS),
    }, 1),
    SuspensionTrainer: () => AutoMovieArchetypeSuspensionTrainer.create({
      ...GYM_INPUTS.suspensionTrainer,
      colors: all(AutoMovieArchetypeSuspensionTrainer.COLORS),
    }),
    TableTennisTable: () => AutoMovieArchetypeTableTennisTable.create({
      ...SPORT_INPUTS.tableTennisTable,
      colors: { top: OWN, net: OWN, band: OWN, stand: OWN },
    }, 1),
    TransitionRack: () => AutoMovieArchetypeTransitionRack.create({
      ...SPORT_INPUTS.transitionRack,
      colors: all(AutoMovieArchetypeTransitionRack.COLORS),
    }, 1),
    TrapBar: () => AutoMovieArchetypeTrapBar.create({
      ...GYM_INPUTS.trapBar,
      colors: all(AutoMovieArchetypeTrapBar.COLORS),
    }),
    WaterPoloBall: () => AutoMovieArchetypeWaterPoloBall.create({
      game: "women",
      color: OWN,
    }, 2),
    WeaponLoop: () => AutoMovieArchetypeWeaponLoop.create({
      kind: "belt", ...COSTUME_INPUTS.beltLoop, strapAt: "middle",
      color: OWN,
    }, 1),
    WeightPlate: () => AutoMovieArchetypeWeightPlate.create({
      ...GYM_INPUTS.weightPlate,
      color: OWN,
    }),
    WoodenDummy: () => AutoMovieArchetypeWoodenDummy.create({
      ...GYM_INPUTS.woodenDummy,
      colors: all(AutoMovieArchetypeWoodenDummy.COLORS),
    }, 1),
    WristRoller: () => AutoMovieArchetypeWristRoller.create({
      ...GYM_INPUTS.wristRoller,
      colors: all(AutoMovieArchetypeWristRoller.COLORS),
    }),
  };
  for (const [name, make] of Object.entries(models))
    test(`${name} publishes the supplied finish on its visible parts`, () => {
      const { model } = prepareArchetype(make());
      const colors = new Map(model.materials.map(({ id, baseColor }) => [id, baseColor.hex]));
      const painted = model.parts.filter(({ material }) => material !== null);
      assert.ok(painted.length > 0, name);
      for (const part of painted) assert.equal(colors.get(part.material!), OWN, part.id);
    });
});
