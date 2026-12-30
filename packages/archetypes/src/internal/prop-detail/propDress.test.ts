import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MOBILITY_INPUTS } from "../../executable/cases/internal/MOBILITY_INPUTS";
import { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import { AutoMovieArchetypeCane } from "../../models/props/equipment/AutoMovieArchetypeCane";
import { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { AutoMovieArchetypeCoin } from "../../models/props/equipment/AutoMovieArchetypeCoin";
import { AutoMovieArchetypeFireTorch } from "../../models/props/equipment/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { AutoMovieArchetypeInfusionStand } from "../../models/props/equipment/AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeInhaler } from "../../models/props/equipment/AutoMovieArchetypeInhaler";
import { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import { AutoMovieArchetypeLantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";
import { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";
import { drawnPoints } from "../test/archetypes/drawnPoints";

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
    const { create, REFERENCE } = AutoMovieArchetypeCameraStand;
    const { clampTravel, plateDepth, switchTravel } = REFERENCE.tripod;
    const states = [0.5, 1].map((share) =>
      ({ clampOpening: [share * clampTravel], powerSwitch: [share * switchTravel] }));
    for (const kind of ["tripod", "ringLightStand"] as const) {
      const make = (options: Options) => create({ ...REFERENCE[kind], kind, ...options });
      assertDetailSelection(make, "hub", states);
      assertRibbed(drawnPoints(make({ detail: "high" }))("lowerJaw"), plateDepth);
    }
    const stick = AutoMovieArchetypeSelfieStick.REFERENCE;
    const jaw = assertDetailNear(
      (options: Options) => AutoMovieArchetypeSelfieStick.create({ ...stick, ...options }),
      ["gripBody", "shutterCap", ...JAWS], 0.006,
      [0.5, 1].map((share) =>
        ({ clampOpening: [share * stick.clampTravel], shutterButton: [share * stick.buttonTravel] })),
    )("lowerJaw");
    assertRibbed(jaw, stick.clampDepth);
  });

  test("shods canes, walkers and wheeled stands", (): void => {
    for (const diameter of [0.016, 0.028]) {
      const shaft = assertDetailNear(
        (options: Options) => AutoMovieArchetypeCane.create({
          sizes: "specimen", height: 0.85, diameter, handleDiameter: 0.032, handleLength: 0.12, mass: 0.45, ...options,
        }),
        ["shaft", "handle"], 0.008,
      )("shaft");
      near(greatest(shaft, ({ x }) => x) - middle(shaft, "x"), 0.75 * diameter);
    }
    for (const model of ["adult", "junior"] as const)
      assertDetailNear(
        (options: Options) => AutoMovieArchetypeWalker.create({ ...MOBILITY_INPUTS.walker, model, ...options }, 9),
        [
          "leftGrip", "rightGrip", "legFrontLeft", "legFrontRight", "legBackLeft", "legBackRight",
          "legFrontLeftWheel", "legFrontRightWheel",
        ], 0.01,
      );
    const wheels = ["frontLeft", "frontRight", "rearLeft", "rearRight"].flatMap((at) => [`${at}Wheel`, `${at}WheelRim`]);
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeWalker.create({
        ...AutoMovieArchetypeWalker.REFERENCE.rollator, variant: "rollator", ...options,
      }),
      ["leftGrip", "rightGrip", "leverLeft", "leverRight", "crownLeft", "crownRight", ...wheels], 0.012,
    );
    assertDetailSelection(
      (options: Options) => AutoMovieArchetypeInfusionStand.create({ height: 1.8, ...options }, 1), "outerTube",
      [{ extension: [0.05] }],
    );
  });

  test("sinks a flashlight's lens, blows a lantern's globe and binds a torch's rags", (): void => {
    const torch = AutoMovieArchetypeTorch;
    for (const model of ["twoCellD", "threeCellD"] as const) {
      const { headLength, switchTravel } = torch.REFERENCE;
      const head = assertDetailNear(
        (options: Options) => torch.create({ ...torch.REFERENCE, model, ...options }),
        ["barrel", "button", "head"], 0.006, [{ switch: [switchTravel / 2] }, { switch: [switchTravel] }],
      )("head");
      const lens = head.filter((point) => round(point) < 1e-9);
      near(greatest(head, ({ y }) => y) - greatest(lens, ({ y }) => y), 0.08 * headLength);
    }
    const globe = assertDetailNear(
      (options: Options) => AutoMovieArchetypeLantern.create({ ...AutoMovieArchetypeLantern.REFERENCE, ...options }),
      ["fount", "collar", "lever", "globe", "cap"], 0.015,
    )("globe");
    const widest = globe.reduce((most, point) => round(point) > round(most) ? point : most);
    const top = greatest(globe, ({ y }) => y);
    const foot = -greatest(globe, ({ y }) => -y);
    const share = (widest.y - foot) / (top - foot);
    assert.ok(share > 0.2 && share < 0.8, `the globe is widest at ${share}`);
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeFireTorch.create({ ...AutoMovieArchetypeFireTorch.REFERENCE, ...options }),
      ["shaft", "head"], 0.016,
    );
  });

  test("shapes what a nurse carries, over the whole stroke of each key and plunger", (): void => {
    const { create, REFERENCE } = AutoMovieArchetypeClinicalMedical;
    const { stethoscope, syringe, needleCap, medicalThermometer: gauge, stretcher } = REFERENCE;
    assertDetailNear(
      (options: Options) => create({ ...stethoscope, kind: "stethoscope", ...options }),
      ["diaphragm", "chest", "leftEarpiece", "rightEarpiece"], 0.005,
    );
    const needle = assertDetailNear(
      (options: Options) => create({ ...syringe, kind: "syringe", ...options }),
      ["flange", "hub", "needle", "seal", "thumbRest"], 0.003,
      [{ plunger: [syringe.stroke / 2] }, { plunger: [syringe.stroke] }],
    )("needle");
    // The point of the bevel lies beside the axis, by nearly half of the needle's width.
    const end = greatest(needle, ({ x }) => x);
    const point = needle.filter(({ x }) => x > end - 1e-9);
    const aside = Math.hypot(middle(point, "y") - middle(needle, "y"), middle(point, "z") - middle(needle, "z"));
    near(aside, 0.47 * syringe.needleDiameter);
    assertDetailNear((options: Options) => create({ ...needleCap, kind: "needleCap", ...options }), ["wall", "end"], 0.003);
    assertDetailNear(
      (options: Options) => create({ ...gauge, kind: "medicalThermometer", ...options }), ["probe", "key", "cover"], 0.003,
      [{ button: [gauge.travel / 2] }, { button: [gauge.travel] }],
    );
    const handles = ["left", "right"].flatMap((side) => ["Head", "Foot"].map((at) => `${side}${at}Handle`));
    assertDetailNear(
      (options: Options) => create({ ...stretcher, kind: "stretcher", ...options }),
      handles.flatMap((handle) => [`${handle}Grip`, `${handle}Foot`]), 0.012,
    );
    const inhaler = AutoMovieArchetypeInhaler.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeInhaler.create({ ...inhaler, ...options }),
      ["foot", "sleeve", "mouthpiece", "canister"], 0.005,
      [{ canister: [inhaler.travel / 2] }, { canister: [inhaler.travel] }],
    );
  });

  test("reeds a coin, splits a ring and cuts its keys", (): void => {
    const { create, STANDARDS } = AutoMovieArchetypeCoin;
    for (const coin of [STANDARDS.oneEuro, STANDARDS.twoEuro]) {
      const rim = assertDetailNear((options: Options) => create({ ...coin, ...options }), ["rim"], 0.001)("rim");
      const crest = rim.filter((point) => round(point) > coin.diameter / 2 - 1e-9);
      // Each of the 119 reeds has two edges.
      assert.equal(new Set(crest.map(({ x, z }) => Math.atan2(z, x).toFixed(6))).size, 2 * 119);
    }
    for (const keyCount of [1, 5]) {
      const keys = Array.from({ length: keyCount }, (_, index) => [`key${index}Bow`, `key${index}Blade`]).flat();
      assertDetailNear(
        (options: Options) => AutoMovieArchetypeKeyRing.create({ ...AutoMovieArchetypeKeyRing.REFERENCE, keyCount, ...options }),
        ["ring", ...keys], 0.002,
      );
    }
  });

  test("draws fans, jewels, clips and buckles by their own outlines", (): void => {
    const { create: fan, REFERENCE: fans } = AutoMovieArchetypeHandFan;
    const { radius, openAngle } = fans.folding;
    // At the minimum the far guard is rib1. There is no interior row.
    assertDetailNear(
      (options: Options) => fan({ ...fans.folding, kind: "folding", ribs: 2, ...options }),
      ["rivet", "rib0", "rib1"], 0.006, [{ spread: [openAngle] }],
    );
    const rib = assertDetailNear(
      (options: Options) => fan({ ...fans.folding, kind: "folding", ribs: 5, ...options }),
      ["rivet", "rib0", "rib1", "rib2", "rib3", "rib4"], 0.006, [{ spread: [openAngle / 2] }, { spread: [openAngle] }],
    )("rib0");
    // Three lights are cut through the stick past its rivet and each has a lower and an upper point.
    const front = greatest(rib, ({ z }) => z);
    const face = rib.filter(({ z }) => z > front - 1e-9);
    const low = -greatest(face, ({ y }) => -y);
    const points = face.filter(({ x, y }) => Math.abs(x) < 1e-9 && y > low + 1e-6 && y < 0.7 * radius);
    assert.equal(new Set(points.map(({ y }) => y.toFixed(6))).size, 6);
    assertDetailNear((options: Options) => fan({ ...fans.paddle, kind: "paddle", ...options }), ["handle", "blade"], 0.004);

    const { create: jewel, REFERENCE: jewels } = AutoMovieArchetypeJewelrySmall;
    const stone = assertDetailNear(
      (options: Options) => jewel({ ...jewels.earring, kind: "earring", side: "left", ...options }), ["stone"], 0.003,
      [{ dropSwing: [30] }],
    )("stone");
    const top = greatest(stone, ({ z }) => z);
    const table = stone.filter(({ z }) => z > top - 1e-9);
    near(greatest(table, ({ x }) => x) - middle(stone, "x"), 0.29 * jewels.earring.stoneDiameter);
    assertDetailNear(
      (options: Options) => jewel({ ...jewels.decorativeHairpin, kind: "decorativeHairpin", ...options }),
      ["ornament", "leftProng", "rightProng"], 0.004,
    );

    const { create: clip, REFERENCE: clips } = AutoMovieArchetypeHairClip;
    assertDetailNear(
      (options: Options) => clip({ ...clips.clawClip, kind: "clawClip", ...options }),
      ["barrel", "wingLeft", "wingRight"], 0.01, [{ jawAngle: [clips.clawClip.jawAngle] }],
    );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeAccessoryWearable.create({
        ...AutoMovieArchetypeAccessoryWearable.REFERENCE, ...options,
      }),
      ["buckle", "keeper"], 0.003,
    );
  });
});
