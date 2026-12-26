import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { frameHumanLimb } from "./frameHumanLimb";
import { layHumanShoulder } from "./layHumanShoulder";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
const SHOULDER: AutoMovieVector3Tuple = [160, 1290, 0];
/** A humerus of 250 mm. */
const HUMERUS: number = 250;
/** The joints of an arm that is raised from the side by an angle in degrees. */
const raised = (angle: number): AutoMovieVector3Tuple[] => {
  const [out, down]: [number, number] = [Math.sin(angle * Math.PI / 180), -Math.cos(angle * Math.PI / 180)];
  return [[20, 1290, 0], SHOULDER, ...[HUMERUS, 2 * HUMERUS].map((way): AutoMovieVector3Tuple => [SHOULDER[0] + way * out, SHOULDER[1] + way * down, 0])];
};
const ARM: readonly AutoMovieVector3Tuple[] = raised(45);
const BODY: IAutoMovieHumanBodyMeasures = {
  ...humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS),
  biacromialBreadth: 362, acromialHeight: 1335, bideltoidBreadth: 432, axillaHeight: 1235, axillaryArmCircumference: 292, upperArmCircumference: 282,
};
/** A calliper reads a tenth of a millimetre. */
const CALLIPER: number = 0.1;

const armpitOf = (form: IHumanLimbForm): number => form.stations.findIndex(({ girth }) => girth.axillaryArmCircumference === 1);
/** How far the arm's outer side lies from the bone at the axillary girth. */
const outsideOf = (change: Partial<IAutoMovieHumanBodyMeasures>): number => {
  const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, { ...BODY, ...change });
  return form.stations[armpitOf(form)]!.outside!;
};

describe("layHumanShoulder", (): void => {
  test.each([15, 45, 80])("takes the axillary girth as far down the humerus as the armpit lies under the joint, with an arm raised by %s degrees", (angle): void => {
    const joints: AutoMovieVector3Tuple[] = raised(angle);
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, joints, BODY);
    const along: AutoMovieVector3Tuple = V.unit(V.sub(joints[2]!, SHOULDER))!;
    const armpit: AutoMovieVector3Tuple = V.add(SHOULDER, V.scale(along, SHOULDER[1] - BODY.axillaHeight));
    assert.ok(Math.abs(frameHumanLimb(joints, AHEAD).ahead(armpit, form.stations[armpitOf(form)]!.place)) <= CALLIPER);
  });

  test("keeps the stations in their order from the clavicle to the elbow", (): void => {
    for (const axillaHeight of [1150, 1235, 1285]) {
      const places: number[] = layHumanShoulder(HUMAN_ARM_FORM, ARM, { ...BODY, axillaHeight }).stations.map(({ place }) => place);
      assert.ok(places.every((place, i) => i === 0 || place > places[i - 1]!), places.join(" "));
    }
  });

  test("draws the outer side of the arm where the stations say", (): void => {
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, BODY);
    const tube: IHumanLimbTube = prepareHumanLimbTube(form, ARM, AHEAD, BODY);
    const laid: readonly IHumanLimbForm.IStation[] = form.stations.filter(({ outside }) => outside !== undefined);
    assert.equal(laid.length, 3);
    for (const { place, outside } of laid) {
      const { origin, side } = tube.frame(place);
      // The side axis of a left arm points to the body.
      const drawn: number = -V.dot(side, V.sub(tube.at(place, 180), origin));
      assert.ok(Math.abs(drawn - outside!) <= CALLIPER, `${drawn} for ${outside} at ${place}`);
    }
  });

  test("follows the breadth over the deltoids, until the trunk pushes the arms aside", (): void => {
    const [narrow, own, pushed, farther]: number[] = [416, 432, 600, 700].map((bideltoidBreadth) => outsideOf({ bideltoidBreadth }));
    assert.ok(narrow! < own! - 1 && own! < pushed!, `${narrow}, ${own}, ${pushed}`);
    assert.equal(farther, pushed);
  });

  test("leaves an arm without these girths as it is", (): void => {
    const plain: IHumanLimbForm = { ...HUMAN_ARM_FORM, stations: HUMAN_ARM_FORM.stations.slice(6) };
    assert.equal(layHumanShoulder(plain, ARM, BODY), plain);
  });
});
