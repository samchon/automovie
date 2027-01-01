import { AutoMovieArchetypeArmour as Armour } from "../../../../templates/weapons/AutoMovieArchetypeArmour";
import { AutoMovieArchetypeBird as Bird } from "../../../../templates/animals/AutoMovieArchetypeBird";
import { AutoMovieArchetypeCrib as Crib } from "../../../../templates/furniture/AutoMovieArchetypeCrib";
import { AutoMovieArchetypeDrawbridge as Drawbridge } from "../../../../templates/architecture/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeEscalator as Escalator } from "../../../../templates/architecture/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeExerciseBike as ExerciseBike } from "../../../../templates/gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeFlower as Flower } from "../../../../templates/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeFoldingKnife as FoldingKnife } from "../../../../templates/props/tool/AutoMovieArchetypeFoldingKnife";
import { AutoMovieArchetypeFootballFlag as FootballFlag } from "../../../../templates/sport/equipment/AutoMovieArchetypeFootballFlag";
import { AutoMovieArchetypeFrog as Frog } from "../../../../templates/animals/AutoMovieArchetypeFrog";
import { AutoMovieArchetypeGrass as Grass } from "../../../../templates/nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeHeavyBag as HeavyBag } from "../../../../templates/gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeInstrumentAccessory as InstrumentAccessory } from "../../../../templates/music/AutoMovieArchetypeInstrumentAccessory";
import { AutoMovieArchetypeLectern as Lectern } from "../../../../templates/furniture/AutoMovieArchetypeLectern";
import { AutoMovieArchetypeLegPress as LegPress } from "../../../../templates/gym/AutoMovieArchetypeLegPress";
import { AutoMovieArchetypeLeverMachine as LeverMachine } from "../../../../templates/gym/AutoMovieArchetypeLeverMachine";
import { AutoMovieArchetypeLoadMount as LoadMount } from "../../../../templates/animals/AutoMovieArchetypeLoadMount";
import { AutoMovieArchetypeMicrophone as Microphone } from "../../../../templates/music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeMixer as Mixer } from "../../../../templates/architecture/AutoMovieArchetypeMixer";
import { AutoMovieArchetypeMule as Mule } from "../../../../templates/animals/AutoMovieArchetypeMule";
import { AutoMovieArchetypeMyriapod as Myriapod } from "../../../../templates/animals/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeNematode as Nematode } from "../../../../templates/animals/AutoMovieArchetypeNematode";
import { AutoMovieArchetypePanel as Panel } from "../../../../templates/architecture/AutoMovieArchetypePanel";
import { AutoMovieArchetypePendantLamp as PendantLamp } from "../../../../templates/props/AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypeQuadrupedBody as QuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedEars as QuadrupedEars } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedEars";
import { AutoMovieArchetypeQuadrupedEquipment as QuadrupedEquipment } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedEquipment";
import { AutoMovieArchetypeRaceRail as RaceRail } from "../../../../templates/sport/field/AutoMovieArchetypeRaceRail";
import { AutoMovieArchetypeRack as Rack } from "../../../../templates/gym/AutoMovieArchetypeRack";
import { AutoMovieArchetypeRhythmicBall as RhythmicBall } from "../../../../templates/gym/AutoMovieArchetypeRhythmicBall";
import { AutoMovieArchetypeRoundabout as Roundabout } from "../../../../templates/architecture/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSeesaw as Seesaw } from "../../../../templates/architecture/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeShear as Shear } from "../../../../templates/props/tool/AutoMovieArchetypeShear";
import { AutoMovieArchetypeShrub as Shrub } from "../../../../templates/nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeSleeve as Sleeve } from "../../../../templates/gym/AutoMovieArchetypeSleeve";
import { AutoMovieArchetypeSnake as Snake } from "../../../../templates/animals/AutoMovieArchetypeSnake";
import { AutoMovieArchetypeStageCarriage as StageCarriage } from "../../../../templates/weapons/AutoMovieArchetypeStageCarriage";
import { AutoMovieArchetypeSwing as Swing } from "../../../../templates/architecture/AutoMovieArchetypeSwing";
import { AutoMovieArchetypeWindInstrument as WindInstrument } from "../../../../templates/music/AutoMovieArchetypeWindInstrument";
import assert from "node:assert/strict";
import { refusePart } from "../../../../internal/test/archetypes/refusePart";
import { expectProduct } from "./expectProduct";

export const SUBJECT_OPERATIONS = [
  ["AC34:Mule", "Mule", "part", "default", () => {
    expectProduct(Mule.part(), { ports: ["leftForeHumerus", "rightForeHumerus"] });
  }],
  ["AC34:QuadrupedBody", "QuadrupedBody", "part", "default", () => {
    expectProduct(QuadrupedBody.part({ body: Mule.REFERENCE.body, withersHeight: 1.6, girth: 1.9, massKg: 540 }), { ports: ["leftForeHumerus", "rightForeHumerus", "muzzle"], kg: 540 });
  }],
  ["AC34:QuadrupedEars", "QuadrupedEars", "part", "default", () => {
    expectProduct(QuadrupedEars.part({ length: 0.18, width: 0.08 }), { ports: ["leftTip", "rightTip"], controls: ["leftEar", "rightEar"] });
  }],
  ["AC34:QuadrupedEquipment", "QuadrupedEquipment", "part", "default", () => {
    expectProduct(QuadrupedEquipment.part({ yoke: { width: 0.7, radius: 0.04, hookOpening: 0.06, massKg: 4 } }), { ports: ["hitch"], kg: 4 });
  }],
  ["AC34:LoadMount.loadBox", "LoadMount", "loadBox", "default", () => {
    expectProduct(LoadMount.loadBox({ length: 0.45, height: 0.35, thickness: 0.2, kg: 12 }), { ports: ["base", "outer"], sites: ["rest", "grip"], kg: 12 });
  }],
  ["AC34:LoadMount.create", "LoadMount", "part", "default", () => {
    const mount = LoadMount.part({ halfSpan: 0.28, padLength: 0.55 });
    for (const name of ["base", "leftMount", "rightMount"]) assert.ok(mount.ports?.[name], name);
  }],
  ["AC34:Bird", "Bird", "part", "default", () => {
    expectProduct(Bird.part({ length: 0.3, span: 0.67 }), { ports: ["leftWingTip", "rightWingTip", "billTip"] });
  }],
  ["AC34:Frog", "Frog", "part", "default", () => {
    expectProduct(Frog.part({ length: 0.09 }), { ports: ["base"], controls: ["leftHindJoint2", "rightForeJoint2"] });
  }],
  ["AC34:Myriapod", "Myriapod", "part", "default", () => {
    expectProduct(Myriapod.part(), { ports: ["tail"] });
  }],
  ["AC34:Nematode", "Nematode", "part", "default", () => {
    expectProduct(Nematode.part({ diameter: 0.005, bend: 60 }), { ports: ["tail"] });
  }],
  ["AC34:Snake", "Snake", "part", "default", () => {
    expectProduct(Snake.part({ bend: 90 }), { ports: ["tail"] });
  }],
  ["AC32:Escalator.way", "Escalator", "way", "runs=down", () => {
    const down = Escalator.way({ lower: ["lobby"], upper: ["mezzanine"], runs: "down" });
    assert.equal(down.direction, "to-from");
    assert.deepEqual(down.points, ["lowerLanding", "lowerCurve", "inclineFoot", "inclineHead", "upperCurve", "upperLanding"]);
  }],
  ["AC32:Drawbridge.way", "Drawbridge", "way", "default", () => {
    const way = Drawbridge.way({ from: ["gate"], to: ["far"] });
    assert.deepEqual(way.points, ["heel", "top", "toe"]);
    assert.deepEqual(way.joints, ["leaf"]);
  }],
  ["AC32:Panel.cutProfile", "Panel", "cutProfile", "default", () => {
    assert.deepEqual(Panel.cutProfile(0.9, 2.1, 0.1), { type: "rectangle", width: 0.9, height: 2.1, sill: 0.1 });
  }],
  ["AC32:Panel.doubleSwing", "Panel", "doubleSwing", "default", () => {
    expectProduct(Panel.doubleSwing(), { sites: ["leftPush", "rightPush"], controls: ["leftSwing", "rightSwing"] });
  }],
  ["AC32:Panel.leaf", "Panel", "leaf", "hingeSide=left", () => {
    expectProduct(Panel.leaf({ hingeSide: "left" }), { ports: ["hinge", "guide", "carrier"], sites: ["push", "pushBack"] });
  }],
  ["AC32:Panel.pivot", "Panel", "pivot", "hingeSide=left", () => {
    expectProduct(Panel.pivot({ hingeSide: "left" }), { sites: ["passage", "push"], controls: ["hinge"] });
  }],
  ["AC32:Panel.slide", "Panel", "slide", "default", () => {
    expectProduct(Panel.slide(), { sites: ["push"], controls: ["slide"] });
  }],
  ["AC33:Mixer.compose", "Mixer", "compose", "material=aluminium", () => {
    expectProduct(Mixer.compose({ material: "aluminium" }), { sites: ["mouth", "grip", "tap", "lift"], controls: ["tap", "lift"] });
  }],
  ["AC33:Mixer.deck", "Mixer", "deck", "hasStream=true", () => {
    refusePart(Mixer.deck({ hasStream: true }), /exposes no control "pouring"/);
    expectProduct(Mixer.deck({ hasStream: true, mixer: Mixer.compose({ stream: { flow: 0.0002, speed: 0.2, falls: 0.15 } }) }), { sites: ["top"], controls: ["pouring"] });
  }],
  ["AC32:Roundabout", "Roundabout", "part", "default", () => {
    expectProduct(Roundabout.part({ radius: 0.8 }), { ports: ["platform", "bar0"] });
  }],
  ["AC32:Seesaw", "Seesaw", "part", "default", () => {
    expectProduct(Seesaw.part({ length: 2.8 }), { ports: ["frontSeat", "rearSeat", "frontLeftGrip", "rearRightGrip"] });
  }],
  ["AC32:Swing", "Swing", "part", "default", () => {
    expectProduct(Swing.part(), { ports: ["leftChain", "rightChain"] });
  }],
  ["AC33:Crib", "Crib", "part", "default", () => {
    expectProduct(Crib.part({ sideSlats: 15 }), { ports: ["leftRailGrip", "top"] });
  }],
  ["AC33:Lectern", "Lectern", "part", "default", () => {
    expectProduct(Lectern.part(), { ports: ["top"] });
  }],
  ["AC35:ExerciseBike", "ExerciseBike", "part", "default", () => {
    expectProduct(ExerciseBike.part(), { sites: ["seat"] });
  }],
  ["AC35:HeavyBag", "HeavyBag", "part", "default", () => {
    expectProduct(HeavyBag.part(), { ports: ["target"] });
  }],
  ["AC35:LegPress", "LegPress", "part", "default", () => {
    expectProduct(LegPress.part({ discs: { load: 40, stack: 0.12, disc: 0.45 } }), { ports: ["seat"] });
  }],
  ["AC35:LeverMachine", "LeverMachine", "part", "default", () => {
    expectProduct(LeverMachine.part(), { sites: ["roller", "seat"] });
    expectProduct(LeverMachine.part({ holds: { spacing: 0.5, height: 0.58, length: 0.12, diameter: 0.032 } }), { sites: ["roller", "leftSeatGrip"] });
  }],
  ["AC35:Rack", "Rack", "part", "default", () => {
    expectProduct(Rack.part({ safety: { height: 0.7, reach: 0.5, thickness: 0.05 } }), { sites: ["rest", "safety"] });
  }],
  ["AC35:RhythmicBall", "RhythmicBall", "part", "default", () => {
    expectProduct(RhythmicBall.part({ diameter: 0.16, massKg: 0.3 }), { kg: 0.3 });
  }],
  ["AC35:Sleeve.create", "Sleeve", "part", "default", () => {
    expectProduct(Sleeve.part({ length: 0.415, diameter: 0.05, collarWidth: 0.03, kg: 4 }), { kg: 4 });
  }],
  ["AC35:Sleeve.plate", "Sleeve", "plate", "default", () => {
    expectProduct(Sleeve.plate({ sleeveDiameter: 0.04, boreDiameter: 0.0408, thickness: 0.026, outerDiameter: 0.3, kg: 4 }), { kg: 4 });
  }],
  ["AC35:Sleeve.bar", "Sleeve", "bar", "default", () => {
    const sleeve = Sleeve.part({ length: 0.36, diameter: 0.04, collarWidth: 0.03, kg: 3 });
    expectProduct(Sleeve.bar({ between: 1.2, shaftDiameter: 0.03, grip: 0.8, hand: 0.14, shaftKg: 10,
      leftSleeve: sleeve, rightSleeve: sleeve }), { kg: 16 });
  }],
  ["AC37:InstrumentAccessory", "InstrumentAccessory", "part", "default", () => {
    expectProduct(InstrumentAccessory.part({ kind: "guitarStrap" }), { kg: 0.12 });
  }],
  ["AC37:Microphone", "Microphone", "part", "default", () => {
    expectProduct(Microphone.part({ kind: "handheld" }), { kg: 0.33 });
  }],
  ["AC37:WindInstrument", "WindInstrument", "part", "default", () => {
    expectProduct(WindInstrument.part({ kind: "flute" }), { kg: 0.4 });
    expectProduct(WindInstrument.part({ kind: "flute", length: 0.66 }), { sites: ["embouchure", "leftKeyRow", "rightKeyRow"] });
    expectProduct(WindInstrument.part({ kind: "flute", length: 0.66, kg: 0.4 }), { kg: 0.4 });
  }],
  ["AC34:Flower", "Flower", "part", "default", () => {
    expectProduct(Flower.part({ massKg: 0.02 }), { kg: 0.02 });
  }],
  ["AC34:Grass", "Grass", "part", "default", () => {
    expectProduct(Grass.part({ massKg: 0.02 }), { kg: 0.02 });
  }],
  ["AC34:Shrub", "Shrub", "part", "default", () => {
    expectProduct(Shrub.part({ height: 1.5, width: 1.2, form: { stems: 4 }, massKg: 2 }), { kg: 2 });
  }],
  ["AC36:PendantLamp", "PendantLamp", "part", "default", () => {
    expectProduct(PendantLamp.part({ sway: 30 }), { sites: ["hook", "grip"] });
  }],
  ["AC36:FoldingKnife", "FoldingKnife", "part", "default", () => {
    expectProduct(FoldingKnife.part({ kg: 0.08 }), { kg: 0.08 });
  }],
  ["AC36:Shear.blade", "Shear", "blade", "handedness=left", () => {
    expectProduct(Shear.blade({ bladeLength: 0.07, bladeWidth: 0.015, thickness: 0.003, shankLength: 0.06, handleOffset: 0.02, pivotSide: "top", handedness: "left" }), { sites: ["cutEdge", "tip"], ports: ["handleMount"] });
  }],
  ["AC36:Shear.ringHandle", "Shear", "ringHandle", "gripMatter=aluminium", () => {
    expectProduct(Shear.ringHandle({ ringBore: 0.02, rimWidth: 0.004, gripMatter: "aluminium" }), { sites: ["grip"], ports: ["base"] });
  }],
  ["AC35:FootballFlag", "FootballFlag", "part", "default", () => {
    expectProduct(FootballFlag.part({ lengths: 2 }), { sites: ["mount"] });
  }],
  ["AC35:RaceRail", "RaceRail", "part", "default", () => {
    expectProduct(RaceRail.part({ radius: 10, lap: 100, post: 0.06, spacing: 5, massKg: 12 }), { sites: ["start"] });
  }],
  ["AC38:Armour.bone", "Armour", "bone", "default", () => {
    assert.equal(Armour.bone("openHelmet"), "head");
    assert.equal(Armour.bone("gauntlet", "right"), "rightHand");
  }],
  ["AC38:StageCarriage.wheel", "StageCarriage", "wheel", "default", () => {
    expectProduct(StageCarriage.wheel({ radius: 0.6, boreRadius: 0.04, width: 0.09, kg: 40 }), { kg: 40, sites: ["rim"] });
  }],
  ["AC38:StageCarriage.create", "StageCarriage", "part", "chassisMatter=aluminium", () => {
    const wheel = StageCarriage.wheel({ radius: 0.6, boreRadius: 0.04, width: 0.09, kg: 40 });
    expectProduct(StageCarriage.part({
      track: 1.4, axleRadius: 0.04, chassisWidth: 0.32, chassisHeight: 0.24, chassisLength: 1.8,
      chassisMatter: "aluminium", cradleHeight: 0.2, cradleLength: 0.9, cradleKg: 50, elevationRange: [-6, 14],
      wheelRadius: 0.6, wheelWidth: 0.09, leftWheel: wheel, rightWheel: wheel, kg: 200,
    }), { kg: 200, controls: ["elevation", "leftSpin", "rightSpin"] });
  }],
] as const;
