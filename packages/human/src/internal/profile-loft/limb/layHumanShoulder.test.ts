import { AutoMovieGeometryIllinois, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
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
import { tapeHumanPoints } from "./tapeHumanPoints";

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

/** The law keeps the stations of the form in their order. */
const ARMPIT: number = HUMAN_ARM_FORM.stations.findIndex(({ girth }) => girth.axillaryArmCircumference === 1);
/** How far the arm's outer side lies from the bone at the axillary girth. */
const outsideOf = (change: Partial<IAutoMovieHumanBodyMeasures>): number => {
  const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, { ...BODY, ...change });
  return form.stations[ARMPIT]!.outside!;
};

describe("layHumanShoulder", (): void => {
  test.each([15, 45, 80])("takes the axillary girth as far down the humerus as the armpit lies under the joint, with an arm raised by %s degrees", (angle): void => {
    const joints: AutoMovieVector3Tuple[] = raised(angle);
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, joints, BODY);
    const along: AutoMovieVector3Tuple = V.unit(V.sub(joints[2]!, SHOULDER))!;
    const armpit: AutoMovieVector3Tuple = V.add(SHOULDER, V.scale(along, SHOULDER[1] - BODY.axillaHeight));
    assert.ok(Math.abs(frameHumanLimb(joints, AHEAD).ahead(armpit, form.stations[ARMPIT]!.place)) <= CALLIPER);
  });

  test("has the axillary girth on a tape that lies square to the humerus", (): void => {
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, BODY);
    const { at }: IHumanLimbTube = prepareHumanLimbTube(form, ARM, AHEAD, BODY);
    const along: AutoMovieVector3Tuple = V.unit(V.sub(ARM[2]!, SHOULDER))!;
    const out: AutoMovieVector3Tuple = V.cross(along, AHEAD);
    const armpit: AutoMovieVector3Tuple = V.add(SHOULDER, V.scale(along, SHOULDER[1] - BODY.axillaHeight));
    const points: [number, number][] = Array.from({ length: 120 }, (_, i) => {
      const place: number = AutoMovieGeometryIllinois.root((one) => V.dot(along, V.sub(at(one, 3 * i), armpit)), 0.9, 1.6, 1e-3, 40)!;
      const point: AutoMovieVector3Tuple = V.sub(at(place, 3 * i), armpit);
      return [V.dot(point, out), V.dot(point, AHEAD)];
    });
    const tape: number = tapeHumanPoints(points);
    assert.ok(Math.abs(tape - BODY.axillaryArmCircumference) <= Math.max(2, 0.005 * BODY.axillaryArmCircumference), `${tape} for ${BODY.axillaryArmCircumference}`);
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

  // The depth of the middle of the upper arm over its girth: 92.6 at 278 on 46 women, 108.3 at 301 on 31 men.
  test.each([["female", 282, 92.6 / 278], ["male", 326, 108.3 / 301]] as const)("a relaxed %s upper arm is deeper than broad", (sex, upperArmCircumference, share): void => {
    const body: IAutoMovieHumanBodyMeasures = { ...BODY, sex, upperArmCircumference, axillaryArmCircumference: upperArmCircumference + 10 };
    const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, ARM, body);
    const { place }: IHumanLimbForm.IStation = form.stations[ARMPIT + 2]!;
    const { at, frame }: IHumanLimbTube = prepareHumanLimbTube(form, ARM, AHEAD, body);
    const { origin, side, front } = frame(place);
    const skin: AutoMovieVector3Tuple[] = Array.from({ length: 120 }, (_, i) => V.sub(at(place, 3 * i), origin));
    const [breadth, depth]: number[] = [side, front].map((axis) => {
      const ways: number[] = skin.map((point) => V.dot(point, axis));
      return Math.max(...ways) - Math.min(...ways);
    });
    // Own: 2 mm, a fiftieth of the depth.
    assert.ok(Math.abs(depth! - share * upperArmCircumference) <= 2, `${breadth} by ${depth} at ${upperArmCircumference}`);
    assert.ok(depth! > 1.08 * breadth!, `${breadth} by ${depth} at ${upperArmCircumference}`);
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
