/**
 * Print how the thumb of a test person leaves the hand, in millimetres and before the parts are joined, as the
 * forms state it and with other numbers of them.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanThumb.ts averageWoman band=0.7 trapezium.place=0.1,trapezium.height=0.2`
 * from packages/human. `band` is the end of the thumb's band. Every other name is a swelling of the palm and its field.
 */
import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_ARM_FORM } from "../../profile-loft/limb/HUMAN_ARM_FORM";
import { HUMAN_FINGER_FORMS } from "../../profile-loft/limb/HUMAN_FINGER_FORMS";
import { HUMAN_PALM_FORM } from "../../profile-loft/limb/HUMAN_PALM_FORM";
import type { IHumanDigitForm } from "../../profile-loft/limb/IHumanDigitForm";
import type { IHumanLimbForm } from "../../profile-loft/limb/IHumanLimbForm";
import { layHumanShoulder } from "../../profile-loft/limb/layHumanShoulder";
import { prepareHumanLimbTube } from "../../profile-loft/limb/prepareHumanLimbTube";
import { sketchHumanHand } from "../../profile-loft/limb/sketchHumanHand";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { cutHumanArmRows } from "./cutHumanArmRows";

/** Way along the hand between two readings. */
const STEP: number = 4;

type Rows = readonly (readonly AutoMovieVector3Tuple[])[];

function tell(name: string, variants: readonly string[]): void {
  const { params } = HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE];
  const [joints, body] = [humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)];
  const bones: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map((joint) => joints[joint]!);
  const arm: ReturnType<typeof prepareHumanLimbTube> = prepareHumanLimbTube(layHumanShoulder(HUMAN_ARM_FORM, bones, body), bones, [0, 0, 1], body, undefined, undefined, true);
  const wrist: AutoMovieVector3Tuple = joints.leftHand!;
  const hand: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(joints.leftMiddleProximal!, wrist))!;
  const knuckles: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints.leftIndexProximal!, joints.leftLittleProximal!);
  const aside: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(knuckles, AutoMovieGeometrySolidVector.scale(hand, AutoMovieGeometrySolidVector.dot(knuckles, hand))))!;
  const turns: number[] = Array.from({ length: 60 }, (_, i) => 6 * i);
  for (const variant of ["", ...variants]) {
    const forms: { palm: IHumanLimbForm; thumb: IHumanDigitForm } = { palm: HUMAN_PALM_FORM, thumb: HUMAN_FINGER_FORMS.thumb! };
    for (const [key, value] of variant.split(",").filter(Boolean).map((one) => one.split("=") as [string, string])) {
      const [swelling, field] = key.split(".") as [string, string?];
      const { skin } = forms.thumb;
      if (field) forms.palm = { ...forms.palm, swellings: { ...forms.palm.swellings, [swelling]: { ...forms.palm.swellings[swelling]!, [field]: Number(value) } } };
      else forms.thumb = { ...forms.thumb, skin: { ...skin, reach: { ...skin.reach, band: { ...skin.reach.band!, to: Number(value) } } } };
    }
    const { palm, digits } = sketchHumanHand(joints, body, [], {}, { palm: forms.palm, fingers: { thumb: forms.thumb } }, arm);
    const parts: readonly Rows[] = [
      Array.from({ length: 80 }, (_, i) => turns.map((turn) => arm.at(2.7 + 0.29 * i / 79, turn))),
      Array.from({ length: 120 }, (_, i) => turns.map((turn) => palm.at(-0.12 + 1.1 * i / 119, turn))),
      digits.thumb!.rows,
    ];
    console.log(`${name} ${variant || "as stated"}`);
    for (const [way, axis] of [["side", aside], ["front", [0, 0, 1]]] as const) {
      const outs: { readonly out: number; readonly thumb: boolean }[] = Array.from({ length: 20 }, (_, i) => {
        const sizes: number[] = parts.map((rows) => Math.max(...cutHumanArmRows(rows, AutoMovieGeometrySolidVector.add(wrist, AutoMovieGeometrySolidVector.scale(hand, STEP * (i - 4))), hand).map((point) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, wrist), axis))));
        return { out: Math.max(...sizes), thumb: sizes[2]! >= Math.max(sizes[0]!, sizes[1]!) };
      });
      console.log(`  ${way}: ${outs.map(({ out, thumb }, i) => `${STEP * (i - 4)}${thumb ? "t" : ""} ${out.toFixed(1)}`).join(", ")}`);
      console.log(`  ${way} slopes: ${outs.slice(1).map(({ out }, i) => (AutoMovieGeometryMath.atan2((out - outs[i]!.out) / STEP, 1) * 180 / Math.PI).toFixed(0)).join(" ")}`);
    }
  }
}

const [person, ...others] = process.argv.slice(2);
tell(person!, others);
