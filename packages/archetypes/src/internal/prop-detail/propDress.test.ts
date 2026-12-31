import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MOBILITY_INPUTS } from "../../executable/cases/internal/MOBILITY_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeAccessoryWearable } from "../../templates/props/AutoMovieArchetypeAccessoryWearable";
import { AutoMovieArchetypeCameraStand } from "../../templates/props/AutoMovieArchetypeCameraStand";
import { AutoMovieArchetypeCane } from "../../templates/props/AutoMovieArchetypeCane";
import { AutoMovieArchetypeClinicalMedical } from "../../templates/props/AutoMovieArchetypeClinicalMedical";
import { AutoMovieArchetypeCoin } from "../../templates/props/AutoMovieArchetypeCoin";
import { AutoMovieArchetypeFireTorch } from "../../templates/props/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeHairClip } from "../../templates/props/AutoMovieArchetypeHairClip";
import { AutoMovieArchetypeHandFan } from "../../templates/props/AutoMovieArchetypeHandFan";
import { AutoMovieArchetypeInfusionStand } from "../../templates/props/AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeInhaler } from "../../templates/props/AutoMovieArchetypeInhaler";
import { AutoMovieArchetypeJewelrySmall } from "../../templates/props/AutoMovieArchetypeJewelrySmall";
import { AutoMovieArchetypeKeyRing } from "../../templates/props/AutoMovieArchetypeKeyRing";
import { AutoMovieArchetypeLantern } from "../../templates/props/AutoMovieArchetypeLantern";
import { AutoMovieArchetypeSelfieStick } from "../../templates/props/AutoMovieArchetypeSelfieStick";
import { AutoMovieArchetypeTorch } from "../../templates/props/AutoMovieArchetypeTorch";
import { AutoMovieArchetypeWalker } from "../../templates/props/AutoMovieArchetypeWalker";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

type Options = Parameters<Parameters<typeof assertDetailNear>[0]>[0];
type Points = readonly IAutoMovieVector3[];

const JAWS = ["lowerJaw", "upperJaw", "clampBack"];
const greatest = (points: Points, of: (point: IAutoMovieVector3) => number): number =>
  points.reduce((most, point) => Math.max(most, of(point)), -Infinity);
const middle = (points: Points, axis: "x" | "y" | "z"): number =>
  (greatest(points, (point) => point[axis]) - greatest(points, (point) => -point[axis])) / 2;
const round = ({ x, z }: IAutoMovieVector3): number => Math.hypot(x, z);
const near = (value: number, expected: number): void =>
  assert.ok(Math.abs(value - expected) <= 1e-9, `${value} vs ${expected}`);

/** The rubber ribs alone reach a phone, and the middle of the jaw lies between two of them. */
function assertRibbed(jaw: Points, depth: number): void {
  const top = greatest(jaw, ({ y }) => y);
  const across = middle(jaw, "z");
  for (const { z } of jaw.filter(({ y }) => y > top - 1e-9)) assert.ok(Math.abs(z - across) > 0.049 * depth);
}

describe("props that stand, light, press and turn in high detail", (): void => {
  test("clamps a phone between ribs at both ends and the middle of its opening", (): void => {
    const { part, REFERENCE } = AutoMovieArchetypeCameraStand;
    const { clampTravel, plateDepth, switchTravel } = REFERENCE.tripod;
    const states = [0.5, 1].map((share) =>
      ({ clampOpening: [share * clampTravel], powerSwitch: [share * switchTravel] }));
    for (const kind of ["tripod", "ringLightStand"] as const) {
      const make = (options: Options) => AutoMovieArchetypePart.use(
        part({ ...REFERENCE[kind], kind }),
        { ...options },
      );
      const { after } = assertDetailSelection(make, "hub", states);
      assertRibbed(after("lowerJaw"), plateDepth);
    }
    const { mass: stickKg, ...stick } = AutoMovieArchetypeSelfieStick.REFERENCE;
    const jaw = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeSelfieStick.part({ ...stick, kg: stickKg }),
        { ...options },
      ),
      ["gripBody", "shutterCap", ...JAWS], 0.006,
      [0.5, 1].map((share) =>
        ({ clampOpening: [share * stick.clampTravel], shutterButton: [share * stick.buttonTravel] })),
    )("lowerJaw");
    assertRibbed(jaw, stick.clampDepth);
  });

  test("shods canes, walkers and wheeled stands", (): void => {
    for (const diameter of [0.016, 0.028]) {
      const shaft = assertDetailNear(
        (options: Options) => AutoMovieArchetypePart.use(
          AutoMovieArchetypeCane.part({
            height: 0.85, diameter, handleDiameter: 0.032, handleLength: 0.12, kg: 0.45,
          }),
          { ...options },
        ),
        ["shaft", "handle"], 0.008,
      )("shaft");
      near(greatest(shaft, ({ x }) => x) - middle(shaft, "x"), 0.75 * diameter);
    }
    const { kind: _walkerKind, variant: _variant, ...walker } = MOBILITY_INPUTS.walker;
    for (const model of ["adult", "junior"] as const)
      assertDetailNear(
        (options: Options) => AutoMovieArchetypePart.use(
          AutoMovieArchetypeWalker.part({ ...walker, model }),
          { ...options, seed: 9 },
        ),
        [
          "leftGrip", "rightGrip", "legFrontLeft", "legFrontRight", "legBackLeft", "legBackRight",
          "legFrontLeftWheel", "legFrontRightWheel",
        ], 0.01,
      );
    const wheels = ["frontLeft", "frontRight", "rearLeft", "rearRight"].flatMap((at) => [`${at}Wheel`, `${at}WheelRim`]);
    const { mass: rollatorKg, ...rollator } = AutoMovieArchetypeWalker.REFERENCE.rollator;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeWalker.part({ ...rollator, variant: "rollator", kg: rollatorKg }),
        { ...options },
      ),
      ["leftGrip", "rightGrip", "leverLeft", "leverRight", "crownLeft", "crownRight", ...wheels], 0.012,
    );
    assertDetailSelection(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeInfusionStand.part({ height: 1.8 }),
        { ...options, seed: 1 },
      ),
      "outerTube",
      [{ extension: [0.05] }],
    );
  });

  test("sinks a flashlight's lens, blows a lantern's globe and binds a torch's rags", (): void => {
    const torch = AutoMovieArchetypeTorch;
    for (const model of ["twoCellD", "threeCellD"] as const) {
      const { headLength, switchTravel } = torch.REFERENCE;
      const head = assertDetailNear(
        (options: Options) => AutoMovieArchetypePart.use(
          torch.part({ ...torch.REFERENCE, model }),
          { ...options },
        ),
        ["barrel", "button", "head"], 0.006, [{ switch: [switchTravel / 2] }, { switch: [switchTravel] }],
      )("head");
      const lens = head.filter((point) => round(point) < 1e-9);
      near(greatest(head, ({ y }) => y) - greatest(lens, ({ y }) => y), 0.08 * headLength);
    }
    const globe = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeLantern.part({ ...AutoMovieArchetypeLantern.REFERENCE }),
        { ...options },
      ),
      ["fount", "collar", "lever", "globe", "cap"], 0.015,
    )("globe");
    const widest = globe.reduce((most, point) => round(point) > round(most) ? point : most);
    const top = greatest(globe, ({ y }) => y);
    const foot = -greatest(globe, ({ y }) => -y);
    const share = (widest.y - foot) / (top - foot);
    assert.ok(share > 0.2 && share < 0.8, `the globe is widest at ${share}`);
    const { mass: fireTorchKg, ...fireTorch } = AutoMovieArchetypeFireTorch.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeFireTorch.part({ ...fireTorch, kg: fireTorchKg }),
        { ...options },
      ),
      ["shaft", "head"], 0.016,
    );
  });

  test("shapes what a nurse carries, over the whole stroke of each key and plunger", (): void => {
    const { part, REFERENCE } = AutoMovieArchetypeClinicalMedical;
    const { stethoscope, syringe, needleCap, medicalThermometer: gauge, stretcher } = REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        part({ ...stethoscope, kind: "stethoscope" }),
        { ...options },
      ),
      ["diaphragm", "chest", "leftEarpiece", "rightEarpiece"], 0.005,
    );
    const needle = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        part({ ...syringe, kind: "syringe" }),
        { ...options },
      ),
      ["flange", "hub", "needle", "seal", "thumbRest"], 0.003,
      [{ plunger: [syringe.stroke / 2] }, { plunger: [syringe.stroke] }],
    )("needle");
    // The point of the bevel lies beside the axis, by nearly half of the needle's width.
    const end = greatest(needle, ({ x }) => x);
    const point = needle.filter(({ x }) => x > end - 1e-9);
    const aside = Math.hypot(middle(point, "y") - middle(needle, "y"), middle(point, "z") - middle(needle, "z"));
    near(aside, 0.47 * syringe.needleDiameter);
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        part({ ...needleCap, kind: "needleCap" }),
        { ...options },
      ),
      ["wall", "end"], 0.003,
    );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        part({ ...gauge, kind: "medicalThermometer" }),
        { ...options },
      ),
      ["probe", "key", "cover"], 0.003,
      [{ button: [gauge.travel / 2] }, { button: [gauge.travel] }],
    );
    const handles = ["left", "right"].flatMap((side) => ["Head", "Foot"].map((at) => `${side}${at}Handle`));
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        part({ ...stretcher, kind: "stretcher" }),
        { ...options },
      ),
      handles.flatMap((handle) => [`${handle}Grip`, `${handle}Foot`]), 0.012,
    );
    const { mass: inhalerKg, ...inhaler } = AutoMovieArchetypeInhaler.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeInhaler.part({ ...inhaler, kg: inhalerKg }),
        { ...options },
      ),
      ["foot", "sleeve", "mouthpiece", "canister"], 0.005,
      [{ canister: [inhaler.travel / 2] }, { canister: [inhaler.travel] }],
    );
  });

  test("reeds a coin, splits a ring and cuts its keys", (): void => {
    const { part, STANDARDS } = AutoMovieArchetypeCoin;
    for (const coin of [STANDARDS.oneEuro, STANDARDS.twoEuro]) {
      const { mass: kg, ...sizes } = coin;
      const rim = assertDetailNear(
        (options: Options) => AutoMovieArchetypePart.use(
          part({ ...sizes, kg }),
          { ...options },
        ),
        ["rim"], 0.001,
      )("rim");
      const crest = rim.filter((point) => round(point) > coin.diameter / 2 - 1e-9);
      // Each of the 119 reeds has two edges.
      assert.equal(new Set(crest.map(({ x, z }) => Math.atan2(z, x).toFixed(6))).size, 2 * 119);
    }
    const { mass: keyRingKg, ...keyRing } = AutoMovieArchetypeKeyRing.REFERENCE;
    for (const keyCount of [1, 5]) {
      const keys = Array.from({ length: keyCount }, (_, index) => [`key${index}Bow`, `key${index}Blade`]).flat();
      assertDetailNear(
        (options: Options) => AutoMovieArchetypePart.use(
          AutoMovieArchetypeKeyRing.part({ ...keyRing, keyCount, kg: keyRingKg }),
          { ...options },
        ),
        ["ring", ...keys], 0.002,
      );
    }
  });

  test("draws fans, jewels, clips and buckles by their own outlines", (): void => {
    const { part: fan, REFERENCE: fans } = AutoMovieArchetypeHandFan;
    const { radius, openAngle } = fans.folding;
    // At the minimum the far guard is rib1. There is no interior row.
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        fan({ ...fans.folding, kind: "folding", ribs: 2 }),
        { ...options },
      ),
      ["rivet", "rib0", "rib1"], 0.006, [{ spread: [openAngle] }],
    );
    const rib = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        fan({ ...fans.folding, kind: "folding", ribs: 5 }),
        { ...options },
      ),
      ["rivet", "rib0", "rib1", "rib2", "rib3", "rib4"], 0.006, [{ spread: [openAngle / 2] }, { spread: [openAngle] }],
    )("rib0");
    // Three lights are cut through the stick past its rivet and each has a lower and an upper point.
    const front = greatest(rib, ({ z }) => z);
    const face = rib.filter(({ z }) => z > front - 1e-9);
    const low = -greatest(face, ({ y }) => -y);
    const points = face.filter(({ x, y }) => Math.abs(x) < 1e-9 && y > low + 1e-6 && y < 0.7 * radius);
    assert.equal(new Set(points.map(({ y }) => y.toFixed(6))).size, 6);
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        fan({ ...fans.paddle, kind: "paddle" }),
        { ...options },
      ),
      ["handle", "blade"], 0.004,
    );

    const { part: jewel, REFERENCE: jewels } = AutoMovieArchetypeJewelrySmall;
    const stone = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        jewel({ ...jewels.earring, kind: "earring", side: "left" }),
        { ...options },
      ),
      ["stone"], 0.003,
      [{ dropSwing: [30] }],
    )("stone");
    const top = greatest(stone, ({ z }) => z);
    const table = stone.filter(({ z }) => z > top - 1e-9);
    near(greatest(table, ({ x }) => x) - middle(stone, "x"), 0.29 * jewels.earring.stoneDiameter);
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        jewel({ ...jewels.decorativeHairpin, kind: "decorativeHairpin" }),
        { ...options },
      ),
      ["ornament", "leftProng", "rightProng"], 0.004,
    );

    const { part: clip, REFERENCE: clips } = AutoMovieArchetypeHairClip;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        clip({ ...clips.clawClip, kind: "clawClip" }),
        { ...options },
      ),
      ["barrel", "wingLeft", "wingRight"], 0.01, [{ jawAngle: [clips.clawClip.jawAngle] }],
    );
    const { mass: beltKg, ...belt } = AutoMovieArchetypeAccessoryWearable.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeAccessoryWearable.part({ ...belt, kg: beltKg }),
        { ...options },
      ),
      ["buckle", "keeper"], 0.003,
    );
  });
});
